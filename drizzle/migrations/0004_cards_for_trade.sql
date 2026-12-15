ALTER TABLE public.cards ADD COLUMN for_trade boolean NOT NULL DEFAULT false;
CREATE INDEX cards_user_for_trade_idx ON public.cards (user_id) WHERE for_trade;