CREATE TYPE public.container_type AS ENUM ('binder','box','slab_case','collection');
CREATE TABLE public.containers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  name text NOT NULL,
  type public.container_type NOT NULL DEFAULT 'binder',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.containers TO authenticated;
GRANT ALL ON public.containers TO service_role;
ALTER TABLE public.containers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own containers" ON public.containers FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE TABLE public.card_containers (
  card_id uuid NOT NULL REFERENCES public.cards(id) ON DELETE CASCADE,
  container_id uuid NOT NULL REFERENCES public.containers(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (card_id, container_id)
);
GRANT SELECT, INSERT, DELETE ON public.card_containers TO authenticated;
GRANT ALL ON public.card_containers TO service_role;
ALTER TABLE public.card_containers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own links select" ON public.card_containers FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "own links insert" ON public.card_containers FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.containers c WHERE c.id = container_id AND c.user_id = auth.uid()) AND EXISTS (SELECT 1 FROM public.cards k WHERE k.id = card_id AND k.user_id = auth.uid()));
CREATE POLICY "own links delete" ON public.card_containers FOR DELETE TO authenticated USING (auth.uid() = user_id);