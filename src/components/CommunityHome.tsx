import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Calendar, Heart, MessageCircle, Store, Users,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

interface JoinedGroup {
  id: string;
  name: string;
  avatar_url: string | null;
  description: string | null;
}

interface UpcomingCampaign {
  id: string;
  title: string;
  activity_date: string;
  location: string;
  image_url: string | null;
}

export default function CommunityHome() {
  const { user } = useAuth();
  const [groups, setGroups] = useState<JoinedGroup[]>([]);
  const [campaigns, setCampaigns] = useState<UpcomingCampaign[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const [gRes, cRes] = await Promise.all([
        supabase
          .from("group_members")
          .select("group_id, groups(id, name, avatar_url, description)")
          .eq("user_id", user.id)
          .limit(6),
        supabase
          .from("activities")
          .select("id, title, activity_date, location, image_url")
          .eq("review_status", "live")
          .gte("activity_date", new Date().toISOString())
          .order("activity_date", { ascending: true })
          .limit(5),
      ]);

      if (gRes.data) {
        const joined = gRes.data
          .map((r: any) => r.groups)
          .filter(Boolean) as JoinedGroup[];
        setGroups(joined);
      }
      if (cRes.data) setCampaigns(cRes.data as unknown as UpcomingCampaign[]);
      setLoading(false);
    };
    load();
  }, [user]);

  if (loading) {
    return (
      <div className="grid md:grid-cols-2 gap-6">
        <Skeleton className="h-60 rounded-xl" />
        <Skeleton className="h-60 rounded-xl" />
      </div>
    );
  }

  return (
    <section className="py-10">
      <div className="container-responsive max-w-6xl mx-auto">
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Heart className="w-6 h-6 text-primary" />
            Welcome back!
          </h2>
          <p className="text-muted-foreground mt-1">
            Stay connected with your communities and upcoming campaigns.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {/* My Communities */}
          <Card className="card-glass">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Users className="w-4 h-4 text-primary" />
                My Communities
              </CardTitle>
            </CardHeader>
            <CardContent>
              {groups.length === 0 ? (
                <div className="text-center py-4">
                  <p className="text-sm text-muted-foreground mb-2">
                    You haven't joined any communities yet.
                  </p>
                  <Button size="sm" variant="outline" asChild>
                    <Link to="/groups">Explore Communities</Link>
                  </Button>
                </div>
              ) : (
                <div className="space-y-2">
                  {groups.map((g) => (
                    <Link
                      key={g.id}
                      to={`/groups/${g.id}`}
                      className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/60 transition-colors"
                    >
                      {g.avatar_url ? (
                        <img
                          src={g.avatar_url}
                          alt={g.name}
                          className="w-9 h-9 rounded-full object-cover"
                        />
                      ) : (
                        <div className="w-9 h-9 rounded-full bg-secondary flex items-center justify-center">
                          <Users className="w-4 h-4 text-secondary-foreground" />
                        </div>
                      )}
                      <span className="text-sm font-medium text-foreground truncate">
                        {g.name}
                      </span>
                    </Link>
                  ))}
                  <Button size="sm" variant="ghost" asChild className="w-full mt-1">
                    <Link to="/groups">View all communities</Link>
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Upcoming Campaigns */}
          <Card className="card-glass">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Calendar className="w-4 h-4 text-primary" />
                Upcoming Campaigns
              </CardTitle>
            </CardHeader>
            <CardContent>
              {campaigns.length === 0 ? (
                <div className="text-center py-4">
                  <p className="text-sm text-muted-foreground mb-2">
                    No upcoming campaigns right now.
                  </p>
                  <Button size="sm" variant="outline" asChild>
                    <Link to="/#view-all-campaigns">Browse Campaigns</Link>
                  </Button>
                </div>
              ) : (
                <div className="space-y-2">
                  {campaigns.map((c) => (
                    <Link
                      key={c.id}
                      to={`/activities/${c.id}`}
                      className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/60 transition-colors"
                    >
                      {c.image_url ? (
                        <img
                          src={c.image_url}
                          alt={c.title}
                          className="w-10 h-10 rounded-lg object-cover"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-lg bg-secondary flex items-center justify-center">
                          <Calendar className="w-4 h-4 text-secondary-foreground" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">
                          {c.title}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(c.activity_date).toLocaleDateString("en-AU", {
                            day: "numeric",
                            month: "short",
                          })}{" "}
                          · {c.location}
                        </p>
                      </div>
                    </Link>
                  ))}
                  <Button size="sm" variant="ghost" asChild className="w-full mt-1">
                    <Link to="/#view-all-campaigns">View all campaigns</Link>
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  );
}
