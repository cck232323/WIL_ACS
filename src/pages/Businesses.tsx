import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Navigation from "@/components/Navigation";
import SEO from "@/components/SEO";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Globe, Mail, MapPin, Phone, Search, ShieldCheck, Store } from "lucide-react";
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
}

export default function Businesses() {
  const [merchants, setMerchants] = useState<MerchantRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    const fetchMerchants = async () => {
      const { data, error } = await supabase
        .from("merchants")
        .select("*")
        .eq("status", "active")
        .order("created_at", { ascending: false });

      if (!error && data) {
        setMerchants(data as unknown as MerchantRow[]);
      }
      setLoading(false);
    };
    fetchMerchants();
  }, []);

  const filtered = merchants.filter(
    (m) =>
      m.name.toLowerCase().includes(search.toLowerCase()) ||
      (m.description || "").toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-background">
      <SEO
        title="Discover Small Businesses"
        description="Browse verified small businesses, social enterprises, and community organisations on AwareNet."
        keywords="small business directory, community businesses, social enterprise Australia"
      />
      <Navigation />

      <div className="container-responsive section-spacing pt-24">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-8">
            <Badge variant="secondary" className="mb-3">
              <Store className="w-3 h-3 mr-1" />
              Business Directory
            </Badge>
            <h1 className="text-3xl md:text-4xl font-bold text-foreground">
              Discover Small Businesses
            </h1>
            <p className="mt-2 text-muted-foreground max-w-xl mx-auto">
              Support local businesses, social enterprises, and community organisations making a difference.
            </p>
          </div>

          <div className="relative max-w-md mx-auto mb-8">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search businesses..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>

          {loading ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-52 rounded-xl" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-16">
              <Store className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
              <p className="text-muted-foreground">No businesses found.</p>
              <Button variant="outline" className="mt-4" asChild>
                <Link to="/for-merchants">List your business</Link>
              </Button>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {filtered.map((m) => (
                <Link key={m.id} to={`/businesses/${m.id}`}>
                  <Card className="card-glass h-full hover:shadow-lg transition-all cursor-pointer group">
                    <CardContent className="p-5">
                      <div className="flex items-start gap-3 mb-3">
                        {m.logo_url ? (
                          <img
                            src={m.logo_url}
                            alt={m.name}
                            className="w-12 h-12 rounded-lg object-cover flex-shrink-0"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-lg bg-secondary flex items-center justify-center flex-shrink-0">
                            <Store className="w-5 h-5 text-secondary-foreground" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <h3 className="font-semibold text-foreground group-hover:text-primary transition-colors truncate">
                            {m.name}
                          </h3>
                          {m.verification_status === "verified" && (
                            <Badge variant="default" className="text-xs mt-1">
                              <ShieldCheck className="w-3 h-3 mr-1" />
                              Verified
                            </Badge>
                          )}
                        </div>
                      </div>

                      {m.description && (
                        <p className="text-sm text-muted-foreground line-clamp-2 mb-3">
                          {m.description}
                        </p>
                      )}

                      <div className="space-y-1 text-xs text-muted-foreground">
                        {m.address && (
                          <div className="flex items-center gap-1.5">
                            <MapPin className="w-3 h-3" />
                            <span className="truncate">{m.address}</span>
                          </div>
                        )}
                        {m.contact_email && (
                          <div className="flex items-center gap-1.5">
                            <Mail className="w-3 h-3" />
                            <span className="truncate">{m.contact_email}</span>
                          </div>
                        )}
                        {m.website_url && (
                          <div className="flex items-center gap-1.5">
                            <Globe className="w-3 h-3" />
                            <span className="truncate">{m.website_url}</span>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
