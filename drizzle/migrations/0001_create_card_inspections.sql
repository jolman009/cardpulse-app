CREATE TABLE public.card_inspections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  card_id uuid NOT NULL REFERENCES public.cards(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid(),
  result jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX card_inspections_card_idx ON public.card_inspections(card_id, created_at DESC);
GRANT SELECT, INSERT, DELETE ON public.card_inspections TO authenticated;
GRANT ALL ON public.card_inspections TO service_role;
ALTER TABLE public.card_inspections ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own inspections select" ON public.card_inspections FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "own inspections insert" ON public.card_inspections FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.cards k WHERE k.id = card_id AND k.user_id = auth.uid()));
CREATE POLICY "own inspections delete" ON public.card_inspections FOR DELETE TO authenticated USING (auth.uid() = user_id);