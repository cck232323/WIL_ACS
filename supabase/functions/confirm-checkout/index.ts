import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@18.5.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
    status,
  });

// Confirm a Stripe Checkout session from the client after redirect.
// This avoids relying ONLY on webhooks for state sync.
serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY") ?? "";

    if (!supabaseUrl || !anonKey || !serviceRoleKey) throw new Error("Missing Supabase env");
    if (!stripeKey) throw new Error("Missing STRIPE_SECRET_KEY");

    const authHeader = req.headers.get("Authorization") ?? req.headers.get("authorization");
    if (!authHeader || !/^Bearer\s+/i.test(authHeader)) return json({ error: "Unauthorized" }, 401);

    const token = authHeader.replace(/^Bearer\s+/i, "").trim();

    const supabaseAuth = createClient(supabaseUrl, anonKey, {
      auth: { persistSession: false },
      global: { headers: { Authorization: `Bearer ${token}` } },
    });

    const { data: claimsData, error: claimsError } = await supabaseAuth.auth.getClaims(token);
    if (claimsError || !claimsData?.claims) return json({ error: "Unauthorized" }, 401);

    const userId = typeof claimsData.claims.sub === "string" ? claimsData.claims.sub : null;
    if (!userId) return json({ error: "Unauthorized" }, 401);

    const body = await req.json().catch(() => ({}));
    const sessionId = String(body?.sessionId || body?.session_id || "").trim();
    const orderId = String(body?.orderId || body?.order_id || "").trim();

    if (!sessionId || !orderId) return json({ error: "Missing sessionId or orderId" }, 400);

    const stripe = new Stripe(stripeKey, { apiVersion: "2025-08-27.basil" });
    const session = await stripe.checkout.sessions.retrieve(sessionId, {
      expand: ["payment_intent"],
    });

    if (session.payment_status !== "paid") {
      return json({ paid: false, payment_status: session.payment_status });
    }

    const metaOrderId = (session.metadata?.order_id as string) || "";
    const metaUserId = (session.metadata?.user_id as string) || "";

    if (metaOrderId && metaOrderId !== orderId) return json({ error: "Order mismatch" }, 400);
    if (metaUserId && metaUserId !== userId) return json({ error: "User mismatch" }, 403);

    const paymentIntentId =
      typeof session.payment_intent === "string" ? session.payment_intent : (session.payment_intent as any)?.id;

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false } });

    const { data: order } = await supabaseAdmin
      .from("orders")
      .select("id,status,user_id")
      .eq("id", orderId)
      .maybeSingle();

    if (!order) return json({ error: "Order not found" }, 404);
    if (order.user_id !== userId) return json({ error: "Forbidden" }, 403);

    // Idempotent: only transition pending -> paid
    if (order.status === "paid") {
      return json({ paid: true, order_id: orderId, already: true });
    }

    await supabaseAdmin
      .from("orders")
      .update({
        status: "paid",
        paid_at: new Date().toISOString(),
        stripe_checkout_session_id: session.id,
        stripe_payment_intent_id: paymentIntentId ?? null,
      })
      .eq("id", orderId);

    return json({ paid: true, order_id: orderId });
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    console.error("[confirm-checkout]", message);
    return json({ error: message }, 500);
  }
});
