import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { CauseProfileService } from '@/lib/services/CauseProfileService';
import { ActivityService } from '@/lib/services/ActivityService';
import { CauseProfileCompatibilityService } from '@/lib/services/CauseProfileCompatibilityService';
import type { Activity, CauseProfile } from '@/lib/types/entities';

interface ScoredActivity extends Activity {
  compatibilityScore: number;
  matchingCauseProfile?: CauseProfile;
}

export const useRecommendedActivities = () => {
  const { user } = useAuth();
  const [recommendedActivities, setRecommendedActivities] = useState<ScoredActivity[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) {
      fetchRecommendations();
    }
  }, [user]);

  const fetchRecommendations = async () => {
    if (!user) return;

    try {
      setLoading(true);
      
      // Fetch user's cause profiles
      const causeProfiles = await CauseProfileService.getUserCauseProfiles(user.id);
      if (causeProfiles.length === 0) {
        setRecommendedActivities([]);
        return;
      }

      // Fetch all activities
      const activities = await ActivityService.getActivities();

      // Score each activity for each cause profile
      const scoredActivities: ScoredActivity[] = [];

      activities.forEach(activity => {
        let bestScore = 0;
        let bestCauseProfile: CauseProfile | undefined;

        causeProfiles.forEach(causeProfile => {
          const score = CauseProfileCompatibilityService.getCompatibilityScore(causeProfile, {
            allowed_pet_sizes: activity.allowed_pet_sizes,
            required_vaccination_status: activity.required_vaccination_status,
            social_requirements: activity.social_requirements,
          });

          if (score > bestScore) {
            bestScore = score;
            bestCauseProfile = causeProfile;
          }
        });

        if (bestScore > 0) {
          scoredActivities.push({
            ...activity,
            compatibilityScore: bestScore,
            matchingCauseProfile: bestCauseProfile,
          });
        }
      });

      // Sort by compatibility score (highest first)
      scoredActivities.sort((a, b) => b.compatibilityScore - a.compatibilityScore);

      setRecommendedActivities(scoredActivities.slice(0, 3)); // Top 3 recommendations
    } catch (error) {
      console.error('Error fetching recommendations:', error);
    } finally {
      setLoading(false);
    }
  };

  return {
    recommendedActivities,
    loading,
    refetch: fetchRecommendations,
  };
};
