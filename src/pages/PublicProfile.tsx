import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { UserService } from "@/lib/services/UserService";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar, MapPin, Users, ArrowLeft } from "lucide-react";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import Navigation from "@/components/Navigation";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

interface Profile {
  id: string;
  username: string | null;
  display_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  created_at: string;
  updated_at: string;
}

interface Activity {
  id: string;
  title: string;
  description: string | null;
  activity_date: string;
  location: string;
  max_participants: number | null;
  creator_id: string;
  image_url: string | null;
  created_at: string;
  updated_at: string;
}

const PublicProfile = () => {
  const { identifier } = useParams<{ identifier: string }>();
  const { toast } = useToast();

  const [profile, setProfile] = useState<Profile | null>(null);
  const [userActivities, setUserActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [userStats, setUserStats] = useState<{
    activitiesCreated: number;
    activitiesJoined: number;
    commentsPosted: number;
  } | null>(null);

  useEffect(() => {
    if (identifier) {
      fetchUserProfile();
    }
  }, [identifier]);

  const fetchUserProfile = async () => {
    if (!identifier) return;
    setLoading(true);

    try {
      let profileData: Profile | null = null;

      // Try to fetch by username first, then by ID
      if (identifier.length === 36 && identifier.includes('-')) {
        // Looks like a UUID, try fetching by ID
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', identifier)
          .maybeSingle();

        if (error && error.code !== 'PGRST116') throw error;
        profileData = data;
      } else {
        // Try fetching by username
        profileData = await UserService.getUserByUsername(identifier);
      }

      if (!profileData) {
        toast({
          title: "User not found",
          description: "The requested user profile could not be found.",
          variant: "destructive",
        });
        return;
      }

      setProfile(profileData);

      // Fetch user's public activities
      const { data: activitiesData, error: activitiesError } = await supabase
        .from('activities')
        .select('*')
        .eq('creator_id', profileData.id)
        .order('created_at', { ascending: false });

      if (activitiesError) throw activitiesError;
      setUserActivities(activitiesData || []);

      // Fetch user stats
      const stats = await UserService.getUserStats(profileData.id);
      setUserStats(stats);

    } catch (error: any) {
      console.error('Error fetching user profile:', error);
      toast({
        title: "Error",
        description: "Failed to load user profile. Please try again.",
        variant: "destructive",
      });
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
            <p className="mt-4 text-muted-foreground">Loading profile...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen">
        <Navigation />
        <div className="container mx-auto px-4 py-8">
          <Card className="card-glass text-center">
            <CardContent className="py-12">
              <h2 className="text-xl font-semibold mb-4">User not found</h2>
              <p className="text-muted-foreground mb-6">The user profile you're looking for doesn't exist.</p>
              <Link to="/activities">
                <Button variant="cause">
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Back to Campaigns
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-secondary/20 to-accent/20">
      <Navigation />
      
      <div className="container mx-auto px-4 py-8 pt-24">
        <div className="max-w-4xl mx-auto">
          {/* Back Button */}
          <Button
            variant="ghost"
            onClick={() => window.history.back()}
            className="mb-6 hover:bg-secondary/80"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>

          {/* Profile Header */}
          <Card className="card-glass mb-8">
            <CardHeader>
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
                <Avatar className="w-20 h-20">
                  <AvatarImage src={profile.avatar_url || undefined} alt={profile.display_name || 'User'} />
                  <AvatarFallback className="text-2xl bg-gradient-to-r from-cause-orange to-cause-coral text-white">
                    {profile.display_name?.charAt(0).toUpperCase() || 'U'}
                  </AvatarFallback>
                </Avatar>
                
                <div className="flex-1">
                  <CardTitle className="text-3xl font-bold text-foreground mb-2">
                    {profile.display_name || 'Anonymous User'}
                  </CardTitle>
                  {profile.username && (
                    <p className="text-muted-foreground mb-4">@{profile.username}</p>
                  )}
                  {profile.bio && (
                    <p className="text-muted-foreground leading-relaxed">{profile.bio}</p>
                  )}
                  
                  {/* User Stats */}
                  {userStats && (
                    <div className="flex flex-wrap gap-4 mt-4">
                      <Badge variant="secondary" className="bg-cause-blue/10 text-cause-blue border-cause-blue/20">
                        {userStats.activitiesCreated} Campaigns Created
                      </Badge>
                      <Badge variant="secondary" className="bg-cause-sage/10 text-cause-sage border-cause-sage/20">
                        {userStats.activitiesJoined} Campaigns Joined
                      </Badge>
                      <Badge variant="secondary" className="bg-cause-coral/10 text-cause-coral border-cause-coral/20">
                        {userStats.commentsPosted} Comments Posted
                      </Badge>
                    </div>
                  )}
                </div>
              </div>
            </CardHeader>
          </Card>

          {/* User's Activities */}
          <Card className="card-glass">
            <CardHeader>
              <CardTitle className="text-xl font-bold text-foreground">
                Campaigns Created by {profile.display_name} ({userActivities.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {userActivities.length === 0 ? (
                <div className="text-center py-12">
                  <div className="text-6xl mb-4">🌍</div>
                  <p className="text-muted-foreground text-lg">
                    No campaigns created yet.
                  </p>
                </div>
              ) : (
                <div className="grid gap-4">
                  {userActivities.map((activity) => (
                    <Link
                      key={activity.id}
                      to={`/activities/${activity.id}`}
                      className="block group"
                    >
                      <div className="p-4 border border-border rounded-xl hover:border-cause-orange/50 hover:bg-secondary/20 transition-all duration-200">
                        <div className="flex justify-between items-start mb-2">
                          <h3 className="font-semibold text-foreground group-hover:text-cause-orange transition-colors">
                            {activity.title}
                          </h3>
                          <Badge 
                            variant={new Date(activity.activity_date) > new Date() ? "default" : "secondary"}
                            className={new Date(activity.activity_date) > new Date() ? "bg-green-100 text-green-800 border-green-200" : ""}
                          >
                            {new Date(activity.activity_date) > new Date() ? "Upcoming" : "Past"}
                          </Badge>
                        </div>
                        
                        {activity.description && (
                          <p className="text-muted-foreground text-sm mb-3 line-clamp-2">
                            {activity.description}
                          </p>
                        )}
                        
                        <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                          <div className="flex items-center gap-1">
                            <Calendar className="w-4 h-4" />
                            {format(new Date(activity.activity_date), 'MMM dd, yyyy')}
                          </div>
                          <div className="flex items-center gap-1">
                            <MapPin className="w-4 h-4" />
                            {activity.location}
                          </div>
                          {activity.max_participants && (
                            <div className="flex items-center gap-1">
                              <Users className="w-4 h-4" />
                              Max {activity.max_participants}
                            </div>
                          )}
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default PublicProfile;