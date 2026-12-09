CREATE TABLE public.collection_shares (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  container_id uuid NOT NULL UNIQUE REFERENCES public.containers(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid(),
  token uuid NOT NULL UNIQUE DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, DELETE ON public.collection_shares TO authenticated;
GRANT ALL ON public.collection_shares TO service_role;

ALTER TABLE public.collection_shares ENABLE ROW LEVEL SECURITY;

CREATE INDEX collection_shares_user_id_idx ON public.collection_shares (user_id);

CREATE POLICY "own collection shares select"
ON public.collection_shares FOR SELECT TO authenticated
USING ((select auth.uid()) = user_id);

CREATE POLICY "own collection shares insert"
ON public.collection_shares FOR INSERT TO authenticated
WITH CHECK (
  (select auth.uid()) = user_id
  AND EXISTS (
    SELECT 1 FROM public.containers c
    WHERE c.id = container_id AND c.user_id = (select auth.uid())
  )
);

CREATE POLICY "own collection shares delete"
ON public.collection_shares FOR DELETE TO authenticated
USING ((select auth.uid()) = user_id);

CREATE OR REPLACE FUNCTION public.get_shared_collection(share_token uuid)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT jsonb_build_object(
    'name', c.name,
    'type', c.type,
    'card_count', (SELECT count(*) FROM public.card_containers cc WHERE cc.container_id = c.id),
    'cards', COALESCE((
      SELECT jsonb_agg(
        jsonb_build_object(
          'id', k.id,
          'player', k.player,
          'team', k.team,
          'year', k.year,
          'manufacturer', k.manufacturer,
          'set_name', k.set_name,
          'card_number', k.card_number,
          'condition', k.condition,
          'grading_company', k.grading_company,
          'grade', k.grade,
          'category', k.category,
          'estimated_value', k.estimated_value,
          'verification', k.verification,
          'front_path', k.front_path
        ) ORDER BY k.player, k.year NULLS LAST, k.id
      )
      FROM (
        SELECT k.*
        FROM public.card_containers cc
        JOIN public.cards k ON k.id = cc.card_id
        WHERE cc.container_id = c.id
        ORDER BY k.player, k.year NULLS LAST, k.id
        LIMIT 200
      ) k
    ), '[]'::jsonb)
  )
  FROM public.collection_shares s
  JOIN public.containers c ON c.id = s.container_id
  WHERE s.token = share_token;
$$;

REVOKE ALL ON FUNCTION public.get_shared_collection(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_shared_collection(uuid) TO anon, authenticated, service_role;