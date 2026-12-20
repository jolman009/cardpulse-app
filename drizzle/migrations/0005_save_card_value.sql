CREATE OR REPLACE FUNCTION public.save_card_value(
  p_card_id uuid,
  p_value numeric,
  p_source text,
  p_note text DEFAULT NULL
) RETURNS void
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  IF p_value IS NOT NULL THEN
    IF p_value < 0 THEN
      RAISE EXCEPTION 'A card value cannot be negative' USING ERRCODE = '22023';
    END IF;
    IF p_source IS NULL OR p_source NOT IN ('ai_estimate', 'ebay_asking', 'user') THEN
      RAISE EXCEPTION 'Unknown value source' USING ERRCODE = '22023';
    END IF;
  END IF;

  UPDATE public.cards
     SET estimated_value = p_value,
         value_note = CASE WHEN p_value IS NULL THEN NULL ELSE NULLIF(btrim(p_note), '') END
   WHERE id = p_card_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Card not found' USING ERRCODE = 'P0002';
  END IF;

  -- Clearing a value keeps the past history; a new value always adds its history entry in this same transaction.
  IF p_value IS NOT NULL THEN
    INSERT INTO public.valuations (card_id, value, source) VALUES (p_card_id, p_value, p_source);
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.save_card_value(uuid, numeric, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_card_value(uuid, numeric, text, text) TO authenticated, service_role;