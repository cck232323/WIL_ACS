import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { MapPin, Calendar, Navigation } from 'lucide-react';
import { format } from 'date-fns';
import { Link } from 'react-router-dom';
import { useNearbyActivities } from '@/hooks/useNearbyActivities';

const NearbyActivities = () => {
  const { nearbyActivities, loading, error } = useNearbyActivities(10);

  if (loading || error || nearbyActivities.length === 0) {
    return null;
  }

  return (
    <div className="mb-12 animate-fade-in">
      <div className="flex items-center gap-3 mb-6">
        <Navigation className="w-6 h-6 text-cause-blue" />
        <h2 className="text-2xl md:text-3xl font-bold text-foreground">
          Nearby Campaigns
        </h2>
      </div>
      
      <div className="grid gap-4 sm:gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
        {nearbyActivities.slice(0, 3).map((activity, index) => (
          <Card 
            key={activity.id} 
            className="card-glass hover-lift group overflow-hidden"
            style={{ animationDelay: `${index * 0.1}s` }}
          >
            <CardContent className="p-6">
              {/* Distance Badge */}
              {activity.distance !== undefined && (
                <div className="mb-4">
                  <span className="inline-flex items-center gap-1 px-3 py-1 bg-cause-blue/10 text-cause-blue rounded-full text-xs font-medium">
                    <Navigation className="w-3 h-3" />
                    {activity.distance.toFixed(1)} km away
                  </span>
                </div>
              )}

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

export default NearbyActivities;
