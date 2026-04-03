import Navigation from "@/components/Navigation";
import SEO from "@/components/SEO";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, BarChart3, CalendarCheck, ShieldCheck, Sparkles, Store, Ticket } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import AuthModal from "@/components/AuthModal";

export default function ForMerchants() {
  const navigate = useNavigate();
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-secondary/20 to-accent/20">
      <SEO
        title="For Small Businesses — Grow your business"
        description="List paid and free community events, manage registrations, and track performance. Built for small businesses in Australia."
        keywords="small business platform, community events, business marketing, Australia"
        type="website"
      />
      <Navigation />

      <div className="container-responsive section-spacing pt-24">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-10">
            <Badge variant="secondary" className="mb-4">For small businesses</Badge>
            <h1 className="text-4xl md:text-5xl font-bold text-foreground">
              Turn your campaigns into predictable growth
            </h1>
            <p className="mt-4 text-lg text-muted-foreground max-w-2xl mx-auto">
              AwareNet helps small businesses, community organisers, and social enterprises
              publish campaigns, manage registrations, and reach potential customers — all in one place.
            </p>

            <div className="flex flex-col sm:flex-row gap-3 justify-center mt-6">
              {user ? (
                <Button className="btn-cause" size="lg" onClick={() => navigate("/merchant")}>
                  Open Business Dashboard
                  <ArrowRight className="ml-2 w-4 h-4" />
                </Button>
              ) : (
                <AuthModal>
                  <Button className="btn-cause" size="lg">
                    Create a business profile
                    <ArrowRight className="ml-2 w-4 h-4" />
                  </Button>
                </AuthModal>
              )}

              <Button variant="outline" size="lg" asChild>
                <Link to="/pricing">See pricing</Link>
              </Button>
            </div>

            <p className="text-xs text-muted-foreground mt-3">
              Phase 1: funnel + messaging. Payments will be integrated next.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-4">
            <Card className="card-glass">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Ticket className="w-4 h-4 text-primary" />
                  Sell tickets (soon)
                </CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                Create paid or free campaigns. We'll handle checkout & confirmation in the next phase.
              </CardContent>
            </Card>

            <Card className="card-glass">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <CalendarCheck className="w-4 h-4 text-primary" />
                  Manage registrations
                </CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                Collect attendee details, cap participants, and keep your campaigns organised.
              </CardContent>
            </Card>

            <Card className="card-glass">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <BarChart3 className="w-4 h-4 text-primary" />
                  See what works
                </CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                Track campaign performance and engagement in your Business Dashboard.
              </CardContent>
            </Card>
          </div>

          <div className="grid md:grid-cols-2 gap-4 mt-6">
            <Card className="card-glass">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <ShieldCheck className="w-4 h-4 text-primary" />
                  Trust & policies
                </CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground space-y-2">
                <p>Clear refund flow, review status, and business verification signals help convert better.</p>
                <p className="text-xs">(Payments + automated refunds will be added in Phase 2.)</p>
              </CardContent>
            </Card>

            <Card className="card-glass">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Sparkles className="w-4 h-4 text-primary" />
                  Featured listing (soon)
                </CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                Add a paid "Featured" boost to get more visibility on the campaigns page.
              </CardContent>
            </Card>
          </div>

          <div className="mt-10">
            <Card className="card-glass">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Store className="w-4 h-4 text-primary" />
                  Who it's for
                </CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                Small businesses • Social enterprises • Community organisers • Non-profits • Local shops • Service providers
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
