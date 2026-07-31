CREATE TABLE public.moodboards (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  name TEXT NOT NULL DEFAULT 'Untitled Moodboard',
  description TEXT NOT NULL DEFAULT '',
  collaborators TEXT NOT NULL DEFAULT '',
  user_name TEXT NOT NULL DEFAULT '',
  user_role TEXT NOT NULL DEFAULT '',
  thumbnail_url TEXT,
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  assets JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.moodboards TO authenticated;
GRANT ALL ON public.moodboards TO service_role;

ALTER TABLE public.moodboards ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own moodboards" ON public.moodboards
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can create their own moodboards" ON public.moodboards
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own moodboards" ON public.moodboards
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete their own moodboards" ON public.moodboards
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE INDEX moodboards_user_id_updated_at_idx ON public.moodboards (user_id, updated_at DESC);

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER moodboards_set_updated_at
  BEFORE UPDATE ON public.moodboards
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();