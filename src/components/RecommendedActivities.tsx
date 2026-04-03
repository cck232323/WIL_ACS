import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { MapPin, Calendar, Sparkles } from 'lucide-react';
import { format } from 'date-fns';
import { Link } from 'react-router-dom';
import { useRecommendedActivities } from '@/hooks/useRecommendedActivities';

const RecommendedActivities = () => {
  const { recommendedActivities, loading } = useRecommendedActivities();

  if (loading || recommendedActivities.length === 0) {
    return null;
  }

  return (
    <div className="mb-12 animate-fade-in">
      <div className="flex items-center gap-3 mb-6">
        <Sparkles className="w-6 h-6 text-cause-orange" />
        <h2 className="text-2xl md:text-3xl font-bold text-foreground">
          Recommended for You
        </h2>
      </div>
      
      <div className="grid gap-4 sm:gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
        {recommendedActivities.map((activity, index) => (
          <Card 
            key={activity.id} 
            className="card-glass hover-lift group overflow-hidden"
            style={{ animationDelay: `${index * 0.1}s` }}
          >
            <CardContent className="p-6">
              {/* Compatibility Badge */}
              <div className="flex justify-between items-start mb-4">
                <Badge className="bg-gradient-to-r from-cause-orange to-cause-coral text-white border-0">
                  {activity.compatibilityScore}% Match
                </Badge>
                {activity.matchingCauseProfile && (
                  <span className="text-xs text-muted-foreground">
                    Aligned with {activity.matchingCauseProfile.name}
                  </span>
                )}
              </div>

              {/* Activity Title */}
              <h3 className="text-lg font-bold text-foreground mb-2 group-hover:text-primary transition-colors">
                {activity.title}
              </h3>
              
              {/* Description */}
              <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
                {activity.description}
              </p>

              {/* Activity Details */}
              <div className="space-y-2 mb-4">
                <div className="flex items-center gap-2 text-xs">
                  <MapPin className="w-4 h-4 text-cause-orange flex-shrink-0" />
                  <span className="text-muted-foreground truncate">{activity.location}</span>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <Calendar className="w-4 h-4 text-cause-blue flex-shrink-0" />
                  <span className="text-muted-foreground">
                    {format(new Date(activity.activity_date), 'MMM dd, yyyy • HH:mm')}
                  </span>
                </div>
              </div>

              {/* Action Button */}
              <Link to={`/activities/${activity.id}`} className="block">
                <Button className="w-full btn-cause">
                  View Details
                </Button>
              </Link>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default RecommendedActivities;
