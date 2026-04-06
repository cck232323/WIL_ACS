import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import Navigation from "@/components/Navigation";
import SEO from "@/components/SEO";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ArrowLeft, Calendar, Globe, Mail, MapPin, Phone, ShieldCheck, Store,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

interface MerchantRow {
  id: string;
  name: string;
  description: string | null;
  logo_url: string | null;
  address: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  website_url: string | null;
  verification_status: string;
  status: string;
  created_at: string;
}

interface ActivityRow {
  id: string;
  title: string;
  activity_date: string;
  location: string;
  image_url: string | null;
  review_status: string;
}

export default function BusinessDetail() {
  const { id } = useParams<{ id: string }>();
  const [merchant, setMerchant] = useState<MerchantRow | null>(null);
  const [campaigns, setCampaigns] = useState<ActivityRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      const [mRes, aRes] = await Promise.all([
        supabase.from("merchants").select("*").eq("id", id).single(),
        supabase
          .from("activities")
          .select("id, title, activity_date, location, image_url, review_status")
          .eq("merchant_id", id)
          .eq("review_status", "live")
          .order("activity_date", { ascending: true }),
      ]);
      if (mRes.data) setMerchant(mRes.data as unknown as MerchantRow);
      if (aRes.data) setCampaigns(aRes.data as unknown as ActivityRow[]);
      setLoading(false);
    };
    load();
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation />
        <div className="container-responsive pt-24 max-w-4xl mx-auto space-y-4">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-40 rounded-xl" />
          <Skeleton className="h-32 rounded-xl" />
        </div>
      </div>
    );
  }

  if (!merchant) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation />
        <div className="container-responsive pt-24 text-center">
          <p className="text-muted-foreground">Business not found.</p>
          <Button variant="outline" className="mt-4" asChild>
            <Link to="/businesses">Back to directory</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <SEO
        title={`${merchant.name} — AwareNet`}
        description={merchant.description || `View ${merchant.name}'s business profile on AwareNet.`}
      />
      <Navigation />

      <div className="container-responsive section-spacing pt-24 max-w-4xl mx-auto">
        <Button variant="ghost" size="sm" asChild className="mb-4">
          <Link to="/businesses">
            <ArrowLeft className="w-4 h-4 mr-1" />
            Back to directory
          </Link>
        </Button>

        {/* Header */}
        <Card className="card-glass mb-6">
          <CardContent className="p-6">
            <div className="flex flex-col sm:flex-row items-start gap-5">
              {merchant.logo_url ? (
                <img
                  src={merchant.logo_url}
                  alt={merchant.name}
                  className="w-20 h-20 rounded-xl object-cover flex-shrink-0"
                />
              ) : (
                <div className="w-20 h-20 rounded-xl bg-secondary flex items-center justify-center flex-shrink-0">
                  <Store className="w-8 h-8 text-secondary-foreground" />
                </div>
              )}

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-2xl font-bold text-foreground">{merchant.name}</h1>
                  {merchant.verification_status === "verified" && (
                    <Badge variant="default">
                      <ShieldCheck className="w-3 h-3 mr-1" />
                      Verified
                    </Badge>
                  )}
                </div>

                {merchant.description && (
                  <p className="mt-2 text-muted-foreground">{merchant.description}</p>
                )}

                <div className="mt-4 flex flex-wrap gap-4 text-sm text-muted-foreground">
                  {merchant.address && (
                    <span className="flex items-center gap-1">
                      <MapPin className="w-4 h-4" />
                      {merchant.address}
                    </span>
                  )}
                  {merchant.contact_email && (
                    <a
                      href={`mailto:${merchant.contact_email}`}
                      className="flex items-center gap-1 hover:text-primary transition-colors"
                    >
                      <Mail className="w-4 h-4" />
                      {merchant.contact_email}
                    </a>
                  )}
                  {merchant.contact_phone && (
                    <a
                      href={`tel:${merchant.contact_phone}`}
                      className="flex items-center gap-1 hover:text-primary transition-colors"
                    >
                      <Phone className="w-4 h-4" />
                      {merchant.contact_phone}
                    </a>
                  )}
                  {merchant.website_url && (
                    <a
                      href={merchant.website_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 hover:text-primary transition-colors"
                    >
                      <Globe className="w-4 h-4" />
                      Website
                    </a>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Campaigns by this business */}
        <Card className="card-glass">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Calendar className="w-5 h-5 text-primary" />
              Campaigns by {merchant.name}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {campaigns.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No live campaigns from this business yet.
              </p>
            ) : (
              <div className="space-y-3">
                {campaigns.map((c) => (
                  <Link
                    key={c.id}
                    to={`/activities/${c.id}`}
                    className="flex items-center gap-3 p-3 rounded-lg hover:bg-muted/60 transition-colors"
                  >
                    {c.image_url ? (
                      <img
                        src={c.image_url}
                        alt={c.title}
                        className="w-14 h-14 rounded-lg object-cover flex-shrink-0"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-lg bg-secondary flex items-center justify-center flex-shrink-0">
                        <Calendar className="w-5 h-5 text-secondary-foreground" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <h4 className="font-medium text-foreground truncate">{c.title}</h4>
                      <p className="text-xs text-muted-foreground">
                        {new Date(c.activity_date).toLocaleDateString("en-AU", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}{" "}
                        · {c.location}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
