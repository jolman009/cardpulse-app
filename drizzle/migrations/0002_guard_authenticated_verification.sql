CREATE OR REPLACE FUNCTION public.guard_card_verification()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.verification = 'authenticated'
     AND (TG_OP = 'INSERT' OR OLD.verification IS DISTINCT FROM 'authenticated')
     AND coalesce(auth.role(), '') <> 'service_role' THEN
    RAISE EXCEPTION 'Authenticated status can only be set by a trusted verification source';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER cards_guard_verification BEFORE INSERT OR UPDATE OF verification ON public.cards
FOR EACH ROW EXECUTE FUNCTION public.guard_card_verification();