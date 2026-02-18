import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { PetService } from '@/lib/services/PetService';
import { ActivityService } from '@/lib/services/ActivityService';
import { PetCompatibilityService } from '@/lib/services/PetCompatibilityService';
import type { Activity, Pet } from '@/lib/types/entities';

interface ScoredActivity extends Activity {
  compatibilityScore: number;
  matchingPet?: Pet;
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
      
      // Fetch user's pets
      const pets = await PetService.getUserPets(user.id);
      if (pets.length === 0) {
        setRecommendedActivities([]);
        return;
      }

      // Fetch all activities
      const activities = await ActivityService.getActivities();

      // Score each activity for each pet
      const scoredActivities: ScoredActivity[] = [];

      activities.forEach(activity => {
        let bestScore = 0;
        let bestPet: Pet | undefined;

        pets.forEach(pet => {
          const score = PetCompatibilityService.getCompatibilityScore(pet, {
            allowed_pet_sizes: activity.allowed_pet_sizes,
            required_vaccination_status: activity.required_vaccination_status,
            social_requirements: activity.social_requirements,
          });

          if (score > bestScore) {
            bestScore = score;
            bestPet = pet;
          }
        });

        if (bestScore > 0) {
          scoredActivities.push({
            ...activity,
            compatibilityScore: bestScore,
            matchingPet: bestPet,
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
