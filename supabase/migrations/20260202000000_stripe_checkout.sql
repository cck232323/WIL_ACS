-- Stripe checkout support for orders

ALTER TABLE public.orders
ADD COLUMN IF NOT EXISTS stripe_checkout_session_id text,
ADD COLUMN IF NOT EXISTS stripe_payment_intent_id text,
ADD COLUMN IF NOT EXISTS platform_fee_cents int NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS merchant_payout_cents int NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_orders_stripe_checkout_session_id ON public.orders(stripe_checkout_session_id);
CREATE INDEX IF NOT EXISTS idx_orders_stripe_payment_intent_id ON public.orders(stripe_payment_intent_id);
