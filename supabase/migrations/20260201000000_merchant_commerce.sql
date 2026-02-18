-- Add merchant onboarding, commerce, review, and recommendation support

-- Merchants
CREATE TABLE IF NOT EXISTS public.merchants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  verification_status text NOT NULL DEFAULT 'unverified' CHECK (verification_status IN ('unverified', 'verified', 'rejected')),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'pending', 'suspended')),
  contact_email text,
  contact_phone text,
  address text,
  website_url text,
  logo_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.merchant_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id uuid NOT NULL REFERENCES public.merchants(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'staff' CHECK (role IN ('owner', 'admin', 'staff')),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'invited', 'suspended')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (merchant_id, user_id)
);

-- Activity review + pricing
ALTER TABLE public.activities
ADD COLUMN IF NOT EXISTS merchant_id uuid REFERENCES public.merchants(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS review_status text NOT NULL DEFAULT 'live' CHECK (review_status IN ('live', 'under_review', 'rejected', 'suspended')),
ADD COLUMN IF NOT EXISTS review_notes text,
ADD COLUMN IF NOT EXISTS reviewed_at timestamptz,
ADD COLUMN IF NOT EXISTS review_flag_count int NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS price_cents int NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS currency text NOT NULL DEFAULT 'AUD';

-- Orders and refunds
CREATE TABLE IF NOT EXISTS public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  activity_id uuid NOT NULL REFERENCES public.activities(id) ON DELETE CASCADE,
  merchant_id uuid REFERENCES public.merchants(id) ON DELETE SET NULL,
  amount_cents int NOT NULL CHECK (amount_cents >= 0),
  currency text NOT NULL DEFAULT 'AUD',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'refunded', 'cancelled')),
  payment_provider text,
  payment_reference text,
  paid_at timestamptz,
  refunded_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, activity_id)
);

ALTER TABLE public.registrations
ADD COLUMN IF NOT EXISTS order_id uuid REFERENCES public.orders(id) ON DELETE SET NULL;

CREATE TABLE IF NOT EXISTS public.refunds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  amount_cents int NOT NULL CHECK (amount_cents >= 0),
  reason text,
  status text NOT NULL DEFAULT 'processed' CHECK (status IN ('pending', 'approved', 'rejected', 'processed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  processed_at timestamptz
);

-- Enable RLS
ALTER TABLE public.merchants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.merchant_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.refunds ENABLE ROW LEVEL SECURITY;

-- Merchant policies
CREATE POLICY "Merchants are viewable by members" ON public.merchants
FOR SELECT USING (
  owner_id = auth.uid() OR
  EXISTS (
    SELECT 1 FROM public.merchant_members mm
    WHERE mm.merchant_id = merchants.id
    AND mm.user_id = auth.uid()
    AND mm.status = 'active'
  )
);

CREATE POLICY "Users can create their own merchants" ON public.merchants
FOR INSERT WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "Merchant admins can update merchants" ON public.merchants
FOR UPDATE USING (
  EXISTS (
    SELECT 1 FROM public.merchant_members mm
    WHERE mm.merchant_id = merchants.id
    AND mm.user_id = auth.uid()
    AND mm.role IN ('owner', 'admin')
    AND mm.status = 'active'
  )
);

CREATE POLICY "Merchant owners can delete merchants" ON public.merchants
FOR DELETE USING (owner_id = auth.uid());

-- Merchant members policies
CREATE POLICY "Merchant members can view memberships" ON public.merchant_members
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.merchant_members mm
    WHERE mm.merchant_id = merchant_members.merchant_id
    AND mm.user_id = auth.uid()
    AND mm.status = 'active'
  )
);

CREATE POLICY "Merchant admins can add members" ON public.merchant_members
FOR INSERT WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.merchant_members mm
    WHERE mm.merchant_id = merchant_members.merchant_id
    AND mm.user_id = auth.uid()
    AND mm.role IN ('owner', 'admin')
    AND mm.status = 'active'
  )
);

CREATE POLICY "Members can leave or admins can remove" ON public.merchant_members
FOR DELETE USING (
  auth.uid() = user_id OR
  EXISTS (
    SELECT 1 FROM public.merchant_members mm
    WHERE mm.merchant_id = merchant_members.merchant_id
    AND mm.user_id = auth.uid()
    AND mm.role IN ('owner', 'admin')
    AND mm.status = 'active'
  )
);

-- Orders policies
CREATE POLICY "Users and merchant members can view orders" ON public.orders
FOR SELECT USING (
  user_id = auth.uid() OR
  EXISTS (
    SELECT 1 FROM public.merchant_members mm
    WHERE mm.merchant_id = orders.merchant_id
    AND mm.user_id = auth.uid()
    AND mm.status = 'active'
  )
);

CREATE POLICY "Users can create their own orders" ON public.orders
FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Refunds policies
CREATE POLICY "Merchant members can view refunds" ON public.refunds
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.orders o
    JOIN public.merchant_members mm ON mm.merchant_id = o.merchant_id
    WHERE o.id = refunds.order_id
    AND mm.user_id = auth.uid()
    AND mm.status = 'active'
  )
);

CREATE POLICY "Merchant members can create refunds" ON public.refunds
FOR INSERT WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.orders o
    JOIN public.merchant_members mm ON mm.merchant_id = o.merchant_id
    WHERE o.id = refunds.order_id
    AND mm.user_id = auth.uid()
    AND mm.role IN ('owner', 'admin')
    AND mm.status = 'active'
  )
);

-- Update activities read policy to respect review status
DROP POLICY IF EXISTS "read activities" ON public.activities;
CREATE POLICY "read activities" ON public.activities
FOR SELECT USING (
  review_status NOT IN ('rejected', 'suspended')
  OR creator_id = auth.uid()
  OR EXISTS (
    SELECT 1 FROM public.merchant_members mm
    WHERE mm.merchant_id = activities.merchant_id
    AND mm.user_id = auth.uid()
    AND mm.status = 'active'
  )
);

-- Triggers for updated_at
CREATE TRIGGER update_merchants_updated_at
BEFORE UPDATE ON public.merchants
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_orders_updated_at
BEFORE UPDATE ON public.orders
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Auto-add owner to merchant members
CREATE OR REPLACE FUNCTION public.add_merchant_owner_member()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.merchant_members (merchant_id, user_id, role)
  VALUES (NEW.id, NEW.owner_id, 'owner')
  ON CONFLICT (merchant_id, user_id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE TRIGGER add_merchant_owner_member
AFTER INSERT ON public.merchants
FOR EACH ROW EXECUTE FUNCTION public.add_merchant_owner_member();

-- Commerce helpers
CREATE OR REPLACE FUNCTION public.create_activity_order(activity_id_param uuid)
RETURNS public.orders AS $$
DECLARE
  activity_record public.activities;
  inserted_order public.orders;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  SELECT * INTO activity_record
  FROM public.activities
  WHERE id = activity_id_param;

  IF activity_record.id IS NULL THEN
    RAISE EXCEPTION 'Activity not found';
  END IF;

  IF activity_record.price_cents <= 0 THEN
    RAISE EXCEPTION 'Activity is free';
  END IF;

  IF activity_record.merchant_id IS NULL THEN
    RAISE EXCEPTION 'Paid activities must belong to a merchant';
  END IF;

  INSERT INTO public.orders (user_id, activity_id, merchant_id, amount_cents, currency, status)
  VALUES (auth.uid(), activity_record.id, activity_record.merchant_id, activity_record.price_cents, activity_record.currency, 'pending')
  ON CONFLICT (user_id, activity_id) DO UPDATE
    SET updated_at = now()
  RETURNING * INTO inserted_order;

  RETURN inserted_order;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.mark_order_paid(order_id_param uuid)
RETURNS public.orders AS $$
DECLARE
  updated_order public.orders;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  UPDATE public.orders
  SET status = 'paid', paid_at = now(), updated_at = now()
  WHERE id = order_id_param
    AND user_id = auth.uid()
    AND status = 'pending'
  RETURNING * INTO updated_order;

  IF updated_order.id IS NULL THEN
    RAISE EXCEPTION 'Order not found or not payable';
  END IF;

  RETURN updated_order;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.create_refund(order_id_param uuid, amount_cents_param int, reason_param text)
RETURNS public.refunds AS $$
DECLARE
  order_record public.orders;
  refund_record public.refunds;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  SELECT * INTO order_record FROM public.orders WHERE id = order_id_param;
  IF order_record.id IS NULL THEN
    RAISE EXCEPTION 'Order not found';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.merchant_members mm
    WHERE mm.merchant_id = order_record.merchant_id
      AND mm.user_id = auth.uid()
      AND mm.role IN ('owner', 'admin')
      AND mm.status = 'active'
  ) THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  INSERT INTO public.refunds (order_id, amount_cents, reason, status, processed_at)
  VALUES (order_record.id, amount_cents_param, reason_param, 'processed', now())
  RETURNING * INTO refund_record;

  UPDATE public.orders
  SET status = 'refunded', refunded_at = now(), updated_at = now()
  WHERE id = order_record.id;

  RETURN refund_record;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Recommended activities (rule-based)
CREATE OR REPLACE FUNCTION public.get_recommended_activities(limit_param int DEFAULT 6)
RETURNS TABLE (
  id uuid,
  title text,
  description text,
  activity_date timestamptz,
  location text,
  image_url text,
  price_cents int,
  currency text,
  recommendation_score int,
  registrations_count int
) AS $$
  WITH registration_counts AS (
    SELECT activity_id, COUNT(*)::int AS registrations_count
    FROM public.registrations
    GROUP BY activity_id
  ),
  scored AS (
    SELECT
      a.id,
      a.title,
      a.description,
      a.activity_date,
      a.location,
      a.image_url,
      a.price_cents,
      a.currency,
      COALESCE(rc.registrations_count, 0) AS registrations_count,
      (
        CASE WHEN a.activity_date BETWEEN now() AND now() + interval '14 days' THEN 30 ELSE 0 END
        + LEAST(COALESCE(rc.registrations_count, 0), 30)
        + CASE WHEN m.verification_status = 'verified' THEN 20 ELSE 0 END
        + CASE WHEN a.price_cents > 0 THEN 10 ELSE 5 END
      )::int AS recommendation_score
    FROM public.activities a
    LEFT JOIN registration_counts rc ON rc.activity_id = a.id
    LEFT JOIN public.merchants m ON m.id = a.merchant_id
    WHERE a.review_status = 'live'
      AND a.activity_date >= now()
  )
  SELECT * FROM scored
  ORDER BY recommendation_score DESC, activity_date ASC
  LIMIT limit_param;
$$ LANGUAGE sql SECURITY DEFINER SET search_path = public;

-- Merchant dashboard metrics
CREATE OR REPLACE FUNCTION public.get_merchant_dashboard_metrics(merchant_id_param uuid)
RETURNS TABLE (
  activities_total int,
  upcoming_activities int,
  registrations_total int,
  paid_orders_total int,
  revenue_cents bigint
) AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.merchant_members mm
    WHERE mm.merchant_id = merchant_id_param
      AND mm.user_id = auth.uid()
      AND mm.status = 'active'
  ) THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  RETURN QUERY
  SELECT
    (SELECT COUNT(*)::int FROM public.activities a WHERE a.merchant_id = merchant_id_param),
    (SELECT COUNT(*)::int FROM public.activities a WHERE a.merchant_id = merchant_id_param AND a.activity_date >= now()),
    (SELECT COUNT(*)::int FROM public.registrations r JOIN public.activities a ON a.id = r.activity_id WHERE a.merchant_id = merchant_id_param),
    (SELECT COUNT(*)::int FROM public.orders o WHERE o.merchant_id = merchant_id_param AND o.status = 'paid'),
    (SELECT COALESCE(SUM(o.amount_cents), 0) FROM public.orders o WHERE o.merchant_id = merchant_id_param AND o.status = 'paid');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.get_merchant_activity_metrics(merchant_id_param uuid)
RETURNS TABLE (
  activity_id uuid,
  title text,
  activity_date timestamptz,
  review_status text,
  price_cents int,
  registrations_count int,
  revenue_cents bigint
) AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.merchant_members mm
    WHERE mm.merchant_id = merchant_id_param
      AND mm.user_id = auth.uid()
      AND mm.status = 'active'
  ) THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  RETURN QUERY
  SELECT
    a.id,
    a.title,
    a.activity_date,
    a.review_status,
    a.price_cents,
    COUNT(r.id)::int AS registrations_count,
    COALESCE(SUM(o.amount_cents), 0) AS revenue_cents
  FROM public.activities a
  LEFT JOIN public.registrations r ON r.activity_id = a.id
  LEFT JOIN public.orders o ON o.activity_id = a.id AND o.status = 'paid'
  WHERE a.merchant_id = merchant_id_param
  GROUP BY a.id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Indexes
CREATE INDEX IF NOT EXISTS idx_merchants_owner_id ON public.merchants(owner_id);
CREATE INDEX IF NOT EXISTS idx_merchant_members_merchant_id ON public.merchant_members(merchant_id);
CREATE INDEX IF NOT EXISTS idx_merchant_members_user_id ON public.merchant_members(user_id);
CREATE INDEX IF NOT EXISTS idx_activities_merchant_id ON public.activities(merchant_id);
CREATE INDEX IF NOT EXISTS idx_activities_review_status ON public.activities(review_status);
CREATE INDEX IF NOT EXISTS idx_orders_user_id ON public.orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_activity_id ON public.orders(activity_id);
CREATE INDEX IF NOT EXISTS idx_orders_merchant_id ON public.orders(merchant_id);
CREATE INDEX IF NOT EXISTS idx_refunds_order_id ON public.refunds(order_id);
