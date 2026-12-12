CREATE TABLE public.board_collaborators (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  board_id UUID NOT NULL REFERENCES public.moodboards(id) ON DELETE CASCADE,
  email TEXT NOT NULL CHECK (email = lower(email)),
  role TEXT NOT NULL CHECK (role IN ('viewer', 'editor')),
  invited_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (board_id, email)
);

ALTER TABLE public.board_collaborators ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.is_board_owner(target_board_id UUID)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.moodboards b
    WHERE b.id = target_board_id AND b.user_id = auth.uid()
  )
$$;

CREATE OR REPLACE FUNCTION public.has_board_access(target_board_id UUID, required_role TEXT DEFAULT NULL)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.board_collaborators c
    WHERE c.board_id = target_board_id
      AND c.email = lower(coalesce(auth.jwt() ->> 'email', ''))
      AND (required_role IS NULL OR c.role = required_role)
  )
$$;

REVOKE ALL ON FUNCTION public.is_board_owner(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.has_board_access(UUID, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_board_owner(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_board_access(UUID, TEXT) TO authenticated;

CREATE POLICY "Owners and invitees can view collaborators"
  ON public.board_collaborators FOR SELECT TO authenticated
  USING (
    email = lower(coalesce(auth.jwt() ->> 'email', ''))
    OR public.is_board_owner(board_id)
  );

CREATE POLICY "Board owners can invite collaborators"
  ON public.board_collaborators FOR INSERT TO authenticated
  WITH CHECK (
    invited_by = auth.uid()
    AND public.is_board_owner(board_id)
  );

CREATE POLICY "Board owners can update collaborator access"
  ON public.board_collaborators FOR UPDATE TO authenticated
  USING (
    public.is_board_owner(board_id)
  )
  WITH CHECK (
    public.is_board_owner(board_id)
  );

CREATE POLICY "Board owners can remove collaborators"
  ON public.board_collaborators FOR DELETE TO authenticated
  USING (
    public.is_board_owner(board_id)
  );

GRANT SELECT, INSERT, UPDATE, DELETE ON public.board_collaborators TO authenticated;

DROP POLICY "Users can view their own moodboards" ON public.moodboards;
DROP POLICY "Users can update their own moodboards" ON public.moodboards;

CREATE POLICY "Owners and collaborators can view moodboards"
  ON public.moodboards FOR SELECT TO authenticated
  USING (
    auth.uid() = user_id
    OR public.has_board_access(id)
  );

CREATE POLICY "Owners and editors can update moodboards"
  ON public.moodboards FOR UPDATE TO authenticated
  USING (
    auth.uid() = user_id
    OR public.has_board_access(id, 'editor')
  )
  WITH CHECK (
    auth.uid() = user_id
    OR public.has_board_access(id, 'editor')
  );

REVOKE UPDATE ON public.moodboards FROM authenticated;
GRANT UPDATE (
  name, description, collaborators, user_name, user_role, thumbnail_url,
  items, assets, settings
) ON public.moodboards TO authenticated;

CREATE OR REPLACE FUNCTION public.can_read_moodboard_asset(target_path TEXT)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.moodboards b
    WHERE (
      (
        b.user_id::text = (storage.foldername(target_path))[1]
        AND target_path = b.user_id::text || '/thumbnails/' || b.id::text || '.png'
      )
      OR b.assets @> jsonb_build_array(jsonb_build_object('path', target_path))
      OR b.items @> jsonb_build_array(jsonb_build_object('path', target_path))
    )
    AND (
      b.user_id = auth.uid()
      OR public.has_board_access(b.id)
    )
  )
$$;

REVOKE ALL ON FUNCTION public.can_read_moodboard_asset(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.can_read_moodboard_asset(TEXT) TO authenticated;

DROP POLICY "Users can read their own moodboard images" ON storage.objects;
CREATE POLICY "Users can read board images they can access"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'moodboard-images'
    AND public.can_read_moodboard_asset(name)
  );

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime')
    AND NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime'
        AND schemaname = 'public'
        AND tablename = 'moodboards'
    )
  THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.moodboards;
  END IF;
END
$$;
