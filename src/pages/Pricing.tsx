import Navigation from "@/components/Navigation";
import SEO from "@/components/SEO";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Check, Crown, Zap } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import AuthModal from "@/components/AuthModal";

type Plan = {
  name: string;
  price: string;
  note: string;
  highlights: string[];
  popular?: boolean;
};

const PLANS: Plan[] = [
  {
    name: "Starter",
    price: "$0",
    note: "For trying the platform",
    highlights: [
      "Create a merchant profile",
      "Publish free campaigns",
      "Basic registration management",
    ],
  },
  {
    name: "Pro",
    price: "$29/mo",
    note: "Best for growing businesses",
    popular: true,
    highlights: [
      "Publish paid campaigns (Phase 2)",
      "Unlimited campaigns",
      "Merchant dashboard analytics",
      "Priority review",
      "Support email access",
    ],
  },
  {
    name: "Growth",
    price: "$79/mo",
    note: "For teams & venues",
    highlights: [
      "Featured listing boost (Phase 2)",
      "Team members",
      "Advanced analytics exports",
      "Custom branding on your public page",
    ],
  },
];

export default function Pricing() {
  const navigate = useNavigate();
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-secondary/20 to-accent/20">
      <SEO
        title="Pricing"
        description="Simple pricing for social impact organisations and small businesses. Start free, upgrade when you’re ready."
        keywords="pricing, social campaign platform, merchant subscription"
        type="website"
      />
      <Navigation />

      <div className="container-responsive section-spacing pt-24">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-10">
            <Badge variant="secondary" className="mb-4">Business plans</Badge>
            <h1 className="text-4xl md:text-5xl font-bold text-foreground">Simple pricing</h1>
            <p className="mt-4 text-lg text-muted-foreground max-w-2xl mx-auto">
              Start free. Upgrade when you’re ready to sell tickets, boost visibility, and unlock advanced tools.
            </p>
            <p className="text-xs text-muted-foreground mt-2">
              Note: checkout + featured listing will be enabled in Phase 2.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {PLANS.map((p) => (
              <Card
                key={p.name}
                className={`card-glass relative ${p.popular ? "ring-2 ring-primary" : ""}`}
              >
                {p.popular && (
                  <Badge className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <Zap className="w-3 h-3 mr-1" /> Most popular
                  </Badge>
                )}

                <CardHeader className="text-center">
                  <CardTitle className="flex items-center justify-center gap-2">
                    {p.name === "Pro" ? <Crown className="w-4 h-4 text-primary" /> : null}
                    {p.name}
                  </CardTitle>
                  <CardDescription>{p.note}</CardDescription>
                  <div className="mt-3">
                    <span className="text-4xl font-bold">{p.price}</span>
                  </div>
                </CardHeader>

                <CardContent className="space-y-4">
                  <ul className="space-y-2 text-sm">
                    {p.highlights.map((h) => (
                      <li key={h} className="flex items-center gap-2">
                        <Check className="w-4 h-4 text-green-500" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>

                  {user ? (
                    <Button
                      className="w-full"
                      variant={p.popular ? "default" : "outline"}
                      onClick={() => navigate("/merchant")}
                    >
                      Open dashboard
                    </Button>
                  ) : (
                    <AuthModal>
                      <Button className="w-full" variant={p.popular ? "default" : "outline"}>
                        Get started
                      </Button>
                    </AuthModal>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="mt-10 text-center">
            <Button variant="outline" asChild>
              <Link to="/for-merchants">Back to business page</Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
