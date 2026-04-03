import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MapPin, Calendar, Users } from "lucide-react";
import { format } from "date-fns";
import { Link, useNavigate } from "react-router-dom";
import Navigation from "@/components/Navigation";
import SEO from "@/components/SEO";
import { ActivityService } from "@/lib/services/ActivityService";
import type { Activity } from "@/lib/types/entities";
import AuthModal from "@/components/AuthModal";
import RecommendedActivities from "@/components/RecommendedActivities";
import NearbyActivities from "@/components/NearbyActivities";

const Activities = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);

  const formatPrice = (priceCents: number, currency: string) => {
    if (!priceCents || priceCents <= 0) return 'Free';
    return new Intl.NumberFormat('en-AU', { style: 'currency', currency }).format(priceCents / 100);
  };

  useEffect(() => {
    fetchActivities();
  }, []);

  const fetchActivities = async () => {
    try {
      const activitiesData = await ActivityService.getActivities();
      setActivities(activitiesData);
    } catch (error) {
      console.error('Error fetching activities:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen">
        <Navigation />
        <div className="flex justify-center items-center h-96">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
            <p className="mt-4 text-muted-foreground">Loading activities...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-secondary/20 to-accent/20">
      <SEO 
        title="Social Campaigns & Events"
        description="Join impactful social campaigns in your area. Discover community events, advocacy meetups, awareness drives, and social change initiatives across Australia."
        keywords="social campaigns, community events, advocacy meetups, awareness drives, social change, community initiatives Australia"
        type="website"
      />
      <Navigation />
      
      <div className="container-responsive section-spacing">
        {/* Header Section */}
        <div className="text-center mb-12 animate-fade-in">
          <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-4">
            Upcoming <span className="text-gradient">Campaigns</span>
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            Join impactful social campaigns in your area and connect with fellow advocates!
          </p>
        </div>

        {/* Smart Recommendations - Only for logged-in users */}
        {user && <RecommendedActivities />}

        {/* Nearby Activities - For all users with location */}
        <NearbyActivities />

        {/* All Activities Section */}
        <div className="mb-6">
          <h2 className="text-2xl md:text-3xl font-bold text-foreground">
            All Campaigns
          </h2>
        </div>

        {activities.length === 0 ? (
          <div className="text-center py-16 animate-scale-in">
            <div className="max-w-md mx-auto card-glass rounded-3xl p-12">
              <div className="text-8xl mb-6">🌍</div>
              <h3 className="text-2xl font-bold mb-4 text-foreground">No Campaigns Available</h3>
              <p className="text-muted-foreground mb-8 leading-relaxed">
                Be the first to create a campaign and bring the community together!
              </p>
              {user && (
                <Link to="/profile">
                  <Button variant="cause" size="lg" className="btn-cause">
                    Create Campaign
                  </Button>
                </Link>
              )}
            </div>
          </div>
        ) : (
          <div className="responsive-grid animate-slide-up">
            {activities.map((activity, index) => (
              <div 
                key={activity.id} 
                className="animate-fade-in"
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <div className="card-glass rounded-2xl overflow-hidden hover-lift group">
                  <div className="p-6">
                    <div className="flex justify-between items-start mb-4">
                      <div className="flex-1">
                        <h3 className="text-xl font-bold text-foreground mb-2 group-hover:text-primary transition-colors">
                          {activity.title}
                        </h3>
                        <p className="text-muted-foreground mb-4 line-clamp-2">{activity.description}</p>
                        
                        <div className="flex flex-wrap gap-3 mb-4">
                          <div className="flex items-center gap-2 px-3 py-1 bg-cause-orange/10 text-cause-orange rounded-full text-sm">
                            <MapPin className="w-4 h-4" />
                            {activity.location}
                          </div>
                          <div className="flex items-center gap-2 px-3 py-1 bg-cause-blue/10 text-cause-blue rounded-full text-sm">
                            <Calendar className="w-4 h-4" />
                            {format(new Date(activity.activity_date), 'MMM dd, yyyy • HH:mm')}
                          </div>
                          <div className="flex items-center gap-2 px-3 py-1 bg-cause-cream/30 text-cause-ocean rounded-full text-sm">
                            {formatPrice(activity.price_cents, activity.currency)}
                          </div>
                          {activity.max_participants && (
                            <div className="flex items-center gap-2 px-3 py-1 bg-cause-sage/10 text-cause-sage rounded-full text-sm">
                              <Users className="w-4 h-4" />
                              Max {activity.max_participants} participants
                            </div>
                          )}
                        </div>

                        <p className="text-sm text-muted-foreground">
                          Organized by <span className="font-medium text-foreground">{activity.profiles?.display_name || 'Unknown'}</span>
                        </p>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex flex-col gap-3 mt-6">
                      <div className="flex gap-2">
                        <Link to={`/activities/${activity.id}`} className="flex-1">
                          <Button variant="outline" className="w-full hover:border-cause-orange hover:text-cause-orange transition-all">
                            View Details
                          </Button>
                        </Link>
                        {user ? (

                          user.id === activity.creator_id ? (
                            <div className="flex-1">
                              <Button className="w-full btn-pet opacity-80" disabled>
                                ✓ Joined (Creator)
                              </Button>
                            </div>
                          ) : (
                            <Link to={`/activities/${activity.id}/register`} className="flex-1">
                              <Button className="w-full btn-pet">
                                {activity.price_cents > 0 ? 'Pay & Register' : 'Join Campaign'}
                              </Button>
                            </Link>
                          )

                        ) : (
                          <AuthModal onSuccess={() => navigate(`/activities/${activity.id}/register`)}>
                            <Button className="w-full btn-cause">
                              {activity.price_cents > 0 ? 'Pay & Register' : 'Join Campaign'}
                            </Button>
                          </AuthModal>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Activities;