-- Board collaboration: members with viewer / editor roles, invite links,
-- version tracking for "last save wins safely", and realtime change feed.

-- ---------------------------------------------------------------------------
-- Version tracking
-- ---------------------------------------------------------------------------
ALTER TABLE public.moodboards ADD COLUMN IF NOT EXISTS version integer NOT NULL DEFAULT 1;
ALTER TABLE public.moodboards ADD COLUMN IF NOT EXISTS updated_by uuid REFERENCES auth.users ON DELETE SET NULL;

CREATE OR REPLACE FUNCTION public.moodboards_track_version()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.user_id IS DISTINCT FROM OLD.user_id THEN
    RAISE EXCEPTION 'The owner of a moodboard cannot be changed';
  END IF;
  NEW.version = OLD.version + 1;
  NEW.updated_by = auth.uid();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

DROP TRIGGER IF EXISTS moodboards_track_version ON public.moodboards;
CREATE TRIGGER moodboards_track_version
  BEFORE UPDATE ON public.moodboards
  FOR EACH ROW EXECUTE FUNCTION public.moodboards_track_version();

-- ---------------------------------------------------------------------------
-- Members and invites
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.board_members (
  board_id uuid NOT NULL REFERENCES public.moodboards ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  email text NOT NULL DEFAULT '',
  display_name text NOT NULL DEFAULT '',
  role text NOT NULL CHECK (role IN ('viewer', 'editor')),
  invited_by uuid REFERENCES auth.users ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (board_id, user_id)
);
CREATE INDEX IF NOT EXISTS board_members_user_id_idx ON public.board_members (user_id);

CREATE TABLE IF NOT EXISTS public.board_invites (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  board_id uuid NOT NULL REFERENCES public.moodboards ON DELETE CASCADE,
  email text NOT NULL,
  role text NOT NULL CHECK (role IN ('viewer', 'editor')),
  token text NOT NULL UNIQUE DEFAULT (
    replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '')
  ),
  created_by uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '14 days'),
  accepted_at timestamptz,
  accepted_by uuid REFERENCES auth.users ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS board_invites_board_id_idx ON public.board_invites (board_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.board_members TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.board_invites TO authenticated;
GRANT ALL ON public.board_members TO service_role;
GRANT ALL ON public.board_invites TO service_role;

ALTER TABLE public.board_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.board_invites ENABLE ROW LEVEL SECURITY;

-- ---------------------------------------------------------------------------
-- Helper checks (security definer so policies don't recurse into each other)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_board_owner(p_board uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.moodboards WHERE id = p_board AND user_id = auth.uid());
$$;

CREATE OR REPLACE FUNCTION public.board_role(p_board uuid)
RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT CASE
    WHEN EXISTS (SELECT 1 FROM public.moodboards WHERE id = p_board AND user_id = auth.uid()) THEN 'owner'
    ELSE (SELECT role FROM public.board_members WHERE board_id = p_board AND user_id = auth.uid())
  END;
$$;

-- True when the storage folder (a user id) belongs to someone who shares a board with the caller.
CREATE OR REPLACE FUNCTION public.shares_board_with(p_folder text)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.moodboards b
    WHERE (
        b.user_id::text = p_folder
        OR EXISTS (SELECT 1 FROM public.board_members m WHERE m.board_id = b.id AND m.user_id::text = p_folder)
      )
      AND (
        b.user_id = auth.uid()
        OR EXISTS (SELECT 1 FROM public.board_members m WHERE m.board_id = b.id AND m.user_id = auth.uid())
      )
  );
$$;

GRANT EXECUTE ON FUNCTION public.is_board_owner(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.board_role(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.shares_board_with(text) TO authenticated;

-- ---------------------------------------------------------------------------
-- Moodboard policies: members can read, editors can write, only owners delete
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "Users can view their own moodboards" ON public.moodboards;
DROP POLICY IF EXISTS "Users can update their own moodboards" ON public.moodboards;

CREATE POLICY "Owners and members can view moodboards" ON public.moodboards
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.board_role(id) IS NOT NULL);

CREATE POLICY "Owners and editors can update moodboards" ON public.moodboards
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id OR public.board_role(id) = 'editor')
  WITH CHECK (auth.uid() = user_id OR public.board_role(id) = 'editor');

-- ---------------------------------------------------------------------------
-- Member policies
-- ---------------------------------------------------------------------------
CREATE POLICY "Members of a board can see each other" ON public.board_members
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.board_role(board_id) IS NOT NULL);

CREATE POLICY "Owners can change member roles" ON public.board_members
  FOR UPDATE TO authenticated
  USING (public.is_board_owner(board_id))
  WITH CHECK (public.is_board_owner(board_id));

CREATE POLICY "Owners can remove members and members can leave" ON public.board_members
  FOR DELETE TO authenticated
  USING (public.is_board_owner(board_id) OR user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- Invite policies (accepting goes through accept_board_invite)
-- ---------------------------------------------------------------------------
CREATE POLICY "Owners can view invites" ON public.board_invites
  FOR SELECT TO authenticated USING (public.is_board_owner(board_id));

CREATE POLICY "Owners can create invites" ON public.board_invites
  FOR INSERT TO authenticated
  WITH CHECK (public.is_board_owner(board_id) AND created_by = auth.uid());

CREATE POLICY "Owners can revoke invites" ON public.board_invites
  FOR DELETE TO authenticated USING (public.is_board_owner(board_id));

CREATE OR REPLACE FUNCTION public.accept_board_invite(p_token text)
RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  inv public.board_invites%ROWTYPE;
  me uuid := auth.uid();
  my_email text := lower(coalesce(auth.jwt() ->> 'email', ''));
  my_name text := coalesce(
    auth.jwt() -> 'user_metadata' ->> 'full_name',
    nullif(trim(concat_ws(' ',
      auth.jwt() -> 'user_metadata' ->> 'first_name',
      auth.jwt() -> 'user_metadata' ->> 'last_name')), ''),
    ''
  );
BEGIN
  IF me IS NULL THEN
    RAISE EXCEPTION 'Sign in to accept this invite';
  END IF;

  SELECT * INTO inv FROM public.board_invites WHERE token = p_token;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'This invite link is not valid';
  END IF;

  -- the owner opening their own link just goes to the board
  IF EXISTS (SELECT 1 FROM public.moodboards WHERE id = inv.board_id AND user_id = me) THEN
    RETURN inv.board_id;
  END IF;

  IF inv.accepted_at IS NOT NULL THEN
    IF inv.accepted_by = me THEN
      RETURN inv.board_id;
    END IF;
    RAISE EXCEPTION 'This invite has already been used';
  END IF;

  IF inv.expires_at < now() THEN
    RAISE EXCEPTION 'This invite has expired. Ask the board owner for a new link';
  END IF;

  IF lower(inv.email) <> my_email THEN
    RAISE EXCEPTION 'This invite was sent to a different email address';
  END IF;

  INSERT INTO public.board_members (board_id, user_id, email, display_name, role, invited_by)
  VALUES (inv.board_id, me, my_email, my_name, inv.role, inv.created_by)
  ON CONFLICT (board_id, user_id) DO UPDATE SET role = EXCLUDED.role;

  UPDATE public.board_invites SET accepted_at = now(), accepted_by = me WHERE id = inv.id;

  RETURN inv.board_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.accept_board_invite(text) TO authenticated;

-- ---------------------------------------------------------------------------
-- Storage: collaborators can read each other's board images
-- ---------------------------------------------------------------------------
CREATE POLICY "Board collaborators can read shared images" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'moodboard-images' AND public.shares_board_with((storage.foldername(name))[1]));

-- ---------------------------------------------------------------------------
-- Realtime: broadcast moodboard saves to everyone who can see the board
-- ---------------------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'moodboards'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.moodboards;
  END IF;
END $$;
