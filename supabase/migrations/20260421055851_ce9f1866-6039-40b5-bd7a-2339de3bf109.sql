
-- Ensure unique pending order per (user, activity) for ON CONFLICT
CREATE UNIQUE INDEX IF NOT EXISTS orders_user_activity_unique
  ON public.orders (user_id, activity_id);

-- 1) create_activity_order
CREATE OR REPLACE FUNCTION public.create_activity_order(activity_id_param uuid)
RETURNS public.orders
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user uuid := auth.uid();
  v_activity public.activities%ROWTYPE;
  v_order public.orders;
BEGIN
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'Not authenticated' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_activity FROM public.activities WHERE id = activity_id_param;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Activity not found';
  END IF;

  IF COALESCE(v_activity.price_cents, 0) <= 0 THEN
    RAISE EXCEPTION 'Activity is free; no order required';
  END IF;

  IF v_activity.merchant_id IS NULL THEN
    RAISE EXCEPTION 'Paid activities must belong to a merchant';
  END IF;

  INSERT INTO public.orders (
    user_id, activity_id, merchant_id, amount_cents, currency, status, payment_provider
  ) VALUES (
    v_user, v_activity.id, v_activity.merchant_id,
    v_activity.price_cents, COALESCE(v_activity.currency, 'AUD'),
    'pending', 'stripe'
  )
  ON CONFLICT (user_id, activity_id) DO UPDATE
    SET updated_at = now(),
        amount_cents = EXCLUDED.amount_cents,
        currency = EXCLUDED.currency,
        merchant_id = EXCLUDED.merchant_id,
        status = CASE WHEN public.orders.status = 'paid' THEN public.orders.status ELSE 'pending' END
  RETURNING * INTO v_order;

  RETURN v_order;
END;
$$;

GRANT EXECUTE ON FUNCTION public.create_activity_order(uuid) TO authenticated;

-- 2) mark_order_paid
CREATE OR REPLACE FUNCTION public.mark_order_paid(order_id_param uuid)
RETURNS public.orders
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user uuid := auth.uid();
  v_order public.orders;
BEGIN
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'Not authenticated' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_order FROM public.orders WHERE id = order_id_param;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found';
  END IF;

  IF v_order.user_id <> v_user AND NOT public.has_role(v_user, 'admin') THEN
    RAISE EXCEPTION 'Forbidden' USING ERRCODE = '42501';
  END IF;

  IF v_order.status = 'paid' THEN
    RETURN v_order;
  END IF;

  IF v_order.status <> 'pending' THEN
    RAISE EXCEPTION 'Order is not payable in status %', v_order.status;
  END IF;

  UPDATE public.orders
    SET status = 'paid', paid_at = now(), updated_at = now()
    WHERE id = order_id_param
  RETURNING * INTO v_order;

  RETURN v_order;
END;
$$;

GRANT EXECUTE ON FUNCTION public.mark_order_paid(uuid) TO authenticated;

-- 3) create_refund
CREATE OR REPLACE FUNCTION public.create_refund(
  order_id_param uuid,
  amount_cents_param integer,
  reason_param text
)
RETURNS public.refunds
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user uuid := auth.uid();
  v_order public.orders;
  v_refund public.refunds;
  v_is_owner boolean := false;
BEGIN
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'Not authenticated' USING ERRCODE = '42501';
  END IF;

  IF amount_cents_param IS NULL OR amount_cents_param <= 0 THEN
    RAISE EXCEPTION 'Refund amount must be positive';
  END IF;

  SELECT * INTO v_order FROM public.orders WHERE id = order_id_param;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found';
  END IF;

  IF v_order.merchant_id IS NOT NULL THEN
    SELECT EXISTS (
      SELECT 1 FROM public.merchants m
      WHERE m.id = v_order.merchant_id AND m.owner_id = v_user
    ) INTO v_is_owner;
  END IF;

  IF NOT v_is_owner AND NOT public.has_role(v_user, 'admin') THEN
    RAISE EXCEPTION 'Only merchant owner or admin can issue refunds' USING ERRCODE = '42501';
  END IF;

  IF v_order.status <> 'paid' THEN
    RAISE EXCEPTION 'Only paid orders can be refunded';
  END IF;

  IF amount_cents_param > v_order.amount_cents THEN
    RAISE EXCEPTION 'Refund exceeds order amount';
  END IF;

  INSERT INTO public.refunds (order_id, amount_cents, reason, status, processed_at)
  VALUES (order_id_param, amount_cents_param, reason_param, 'processed', now())
  RETURNING * INTO v_refund;

  UPDATE public.orders
    SET status = 'refunded', refunded_at = now(), updated_at = now()
    WHERE id = order_id_param;

  RETURN v_refund;
END;
$$;

GRANT EXECUTE ON FUNCTION public.create_refund(uuid, integer, text) TO authenticated;
