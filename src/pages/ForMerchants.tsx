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
        title="For Merchants — Grow your pet business"
        description="List paid and free pet-friendly events, manage registrations, and track performance. Built for pet businesses in Australia."
        keywords="pet events platform, dog training bookings, pet business marketing, Australia"
        type="website"
      />
      <Navigation />

      <div className="container-responsive section-spacing pt-24">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-10">
            <Badge variant="secondary" className="mb-4">For pet businesses</Badge>
            <h1 className="text-4xl md:text-5xl font-bold text-foreground">
              Turn your events into predictable revenue
            </h1>
            <p className="mt-4 text-lg text-muted-foreground max-w-2xl mx-auto">
              Paw-fect Gatherings helps dog trainers, pet stores, indoor training venues, and community organisers
              publish events, manage registrations, and measure performance — all in one place.
            </p>

            <div className="flex flex-col sm:flex-row gap-3 justify-center mt-6">
              {user ? (
                <Button className="btn-pet" size="lg" onClick={() => navigate("/merchant")}>
                  Open Merchant Dashboard
                  <ArrowRight className="ml-2 w-4 h-4" />
                </Button>
              ) : (
                <AuthModal>
                  <Button className="btn-pet" size="lg">
                    Create a merchant profile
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
                Create paid or free activities. We’ll handle checkout & confirmation in the next phase.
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
                Collect attendee details, cap participants, and keep your events organised.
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
                Track activity performance and revenue in your Merchant Dashboard.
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
                <p>Clear refund flow, review status, and merchant verification signals help convert better.</p>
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
                Add a paid “Featured” boost to get more visibility on the activities page.
              </CardContent>
            </Card>
          </div>

          <div className="mt-10">
            <Card className="card-glass">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Store className="w-4 h-4 text-primary" />
                  Who it’s for
                </CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                Dog training schools • Indoor training venues • Pet-friendly cafés • Pet stores • Groomers • Community organisers
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
