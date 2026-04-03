import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MapPin, Clock, Users, Star } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { ActivityService } from "@/lib/services/ActivityService";
import { format } from "date-fns";
import { useAuth } from "@/contexts/AuthContext";
import AuthModal from "./AuthModal";

interface Activity {
  id: string;
  title: string;
  description: string;
  location: string;
  activity_date: string;
  max_participants: number | null;
  price_cents: number;
  currency: string;
  image_url: string | null;
  created_at: string;
  profiles?: {
    display_name: string;
  } | null;
}

const FeaturedActivities = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);

  const formatPrice = (priceCents: number, currency: string) => {
    if (!priceCents || priceCents <= 0) return 'Free';
    return new Intl.NumberFormat('en-AU', { style: 'currency', currency }).format(priceCents / 100);
  };

  useEffect(() => {
    fetchFeaturedActivities();
  }, []);

  const fetchFeaturedActivities = async () => {
    try {
      const data = await ActivityService.getActivities({ limit: 6 });
      setActivities(data as unknown as Activity[] || []);
    } catch (error) {
      console.error('Error fetching featured activities:', error);
    } finally {
      setLoading(false);
    }
  };
  return (
    <section 
      id="activities" 
      className="py-20 relative overflow-hidden bg-gradient-to-br from-background via-muted/30 to-background"
    >
      {/* Decorative background elements */}
      <div className="absolute inset-0 opacity-40">
        <div className="absolute top-10 left-10 w-32 h-32 rounded-full bg-gradient-to-br from-cause-sage/20 to-cause-blue/15 blur-3xl"></div>
        <div className="absolute top-32 right-16 w-40 h-40 rounded-full bg-gradient-to-br from-cause-coral/15 to-cause-ocean/12 blur-3xl"></div>
        <div className="absolute bottom-20 left-1/4 w-36 h-36 rounded-full bg-gradient-to-br from-cause-cream/25 to-cause-sage/15 blur-3xl"></div>
        <div className="absolute bottom-32 right-1/3 w-28 h-28 rounded-full bg-gradient-to-br from-cause-blue/18 to-cause-coral/12 blur-2xl"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 rounded-full bg-gradient-to-br from-primary/5 to-secondary/8 blur-3xl"></div>
      </div>
      
      {/* Subtle pattern overlay */}
      <div className="absolute inset-0 opacity-[0.015]" style={{
        backgroundImage: `radial-gradient(circle at 2px 2px, hsl(var(--foreground)) 1px, transparent 0)`,
        backgroundSize: '60px 60px'
      }}></div>
      
      {/* Grid pattern */}
      <div className="absolute inset-0 opacity-[0.02]" style={{
        backgroundImage: `linear-gradient(hsl(var(--foreground)) 1px, transparent 1px), linear-gradient(90deg, hsl(var(--foreground)) 1px, transparent 1px)`,
        backgroundSize: '80px 80px'
      }}></div>
      
      <div className="max-w-7xl mx-auto px-6 sm:px-8 relative z-10">
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-bold text-foreground mb-4">
            Featured Campaigns
          </h2>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Discover impactful social campaigns happening near you this week
          </p>
        </div>

        {loading ? (
          <div className="flex justify-center items-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : activities.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">No campaigns available yet. Be the first to create one!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {activities.map((activity) => (
              <Card key={activity.id} className="shadow-card hover:shadow-warm transition-smooth hover:-translate-y-1 border-0 bg-card/90 backdrop-blur-sm">
                <CardHeader className="pb-4">
                  <div className="flex items-center justify-between mb-3">
                    <Badge 
                      variant="secondary" 
                      className="bg-cause-cream text-cause-orange border-cause-orange/20"
                    >
                      Campaign
                    </Badge>
                    <div className="text-4xl">🌍</div>
                  </div>
                  <CardTitle className="text-xl font-semibold text-foreground">
                    {activity.title}
                  </CardTitle>
                </CardHeader>
                
                <CardContent className="space-y-4">
                  <p className="text-muted-foreground text-sm leading-relaxed">
                    {activity.description}
                  </p>
                  
                  <div className="space-y-2">
                    <div className="flex items-center text-sm text-muted-foreground">
                      <MapPin className="w-4 h-4 mr-2 text-cause-coral" />
                      {activity.location}
                    </div>
                    <div className="flex items-center text-sm text-muted-foreground">
                      <Clock className="w-4 h-4 mr-2 text-cause-blue" />
                      {format(new Date(activity.activity_date), 'MMM dd, yyyy • HH:mm')}
                    </div>
                    {activity.max_participants && (
                      <div className="flex items-center text-sm text-muted-foreground">
                        <Users className="w-4 h-4 mr-2 text-cause-sage" />
                        Max {activity.max_participants} participants
                      </div>
                    )}
                    <div className="flex items-center text-sm text-muted-foreground">
                      <Star className="w-4 h-4 mr-2 text-cause-cream" />
                      {formatPrice(activity.price_cents, activity.currency)}
                    </div>
                  </div>
                  
                  <p className="text-xs text-muted-foreground">
                    Organized by {activity.profiles?.display_name || 'Unknown'}
                  </p>
                </CardContent>
                
                <CardFooter className="pt-4">
                  <div className="w-full space-y-2">
                    <div className="flex justify-between items-center">
                      <Badge variant="outline" className="text-cause-ocean border-cause-ocean/30">
                        Upcoming
                      </Badge>
                      <Link to={`/activities/${activity.id}`}>
                        <Button variant="cause" size="sm" className="transition-bounce">
                          View Details
                        </Button>
                      </Link>
                    </div>
                    <div className="w-full">
                      {user ? (
                        <Link to={`/activities/${activity.id}/register`} className="w-full block">
                          <Button variant="hero" size="sm" className="w-full transition-bounce">
                            Join Campaign
                          </Button>
                        </Link>
                      ) : (
                        <AuthModal onSuccess={() => navigate(`/activities/${activity.id}/register`)}>
                          <Button variant="hero" size="sm" className="w-full transition-bounce">
                         Join Campaign
                          </Button>
                        </AuthModal>
                      )}
                    </div>
                  </div>
                </CardFooter>
              </Card>
            ))}
          </div>
        )}

        <div id="view-all-campaigns" className="text-center mt-12 scroll-mt-24">
          <Link to="/activities">
            <Button variant="outline" size="lg" className="transition-bounce hover:shadow-card">
              View All Campaigns
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
};

export default FeaturedActivities;
