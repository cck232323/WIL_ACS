import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Navigation from "@/components/Navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, CheckCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export default function PaymentSuccess() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const sessionId = params.get("session_id") || "";
    const orderId = params.get("order_id") || "";

    const run = async () => {
      try {
        if (!sessionId || !orderId) {
          throw new Error("Missing session_id or order_id");
        }

        const { data, error } = await supabase.functions.invoke("confirm-checkout", {
          body: { sessionId, orderId },
        });

        if (error) throw error;

        if (!data?.paid) {
          throw new Error("Payment not confirmed yet. Please wait and refresh.");
        }

        toast({ title: "Payment confirmed", description: "Your registration payment was successful." });
      } catch (e: any) {
        toast({
          title: "Payment confirmation failed",
          description: e?.message || "Please contact support.",
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };

    run();
  }, [params, toast]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-secondary/20 to-accent/20">
      <Navigation />
      <div className="container mx-auto px-4 py-24">
        <div className="max-w-xl mx-auto">
          <Card className="card-glass">
            <CardHeader>
              <CardTitle className="text-2xl">Payment status</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {loading ? (
                <div className="flex items-center gap-3 text-muted-foreground">
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Confirming your payment…</span>
                </div>
              ) : (
                <div className="flex items-center gap-3">
                  <CheckCircle className="w-6 h-6 text-green-500" />
                  <span className="font-medium">Confirmed</span>
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-2">
                <Button className="btn-cause" onClick={() => navigate("/activities")}>Browse campaigns</Button>
                <Button variant="outline" onClick={() => navigate("/profile")}>Go to profile</Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
