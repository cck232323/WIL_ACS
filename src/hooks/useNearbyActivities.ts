import { useState, useEffect } from 'react';
import { ActivityService } from '@/lib/services/ActivityService';
import type { Activity } from '@/lib/types/entities';

interface NearbyActivity extends Activity {
  distance?: number;
}

export const useNearbyActivities = (maxDistance: number = 10) => {
  const [nearbyActivities, setNearbyActivities] = useState<NearbyActivity[]>([]);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getUserLocation();
  }, []);

  useEffect(() => {
    if (userLocation) {
      fetchNearbyActivities();
    }
  }, [userLocation]);

  const getUserLocation = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser');
      return;
    }

    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setUserLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
        setError(null);
      },
      (err) => {
        setError('Unable to retrieve your location');
        console.error('Geolocation error:', err);
        setLoading(false);
      }
    );
  };

  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const R = 6371; // Earth's radius in km
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  const toRad = (value: number): number => {
    return (value * Math.PI) / 180;
  };

  const fetchNearbyActivities = async () => {
    if (!userLocation) return;

    try {
      setLoading(true);
      const activities = await ActivityService.getActivities();

      const activitiesWithDistance: NearbyActivity[] = activities
        .filter(a => typeof a.latitude === 'number' && typeof a.longitude === 'number')
        .map(a => ({
          ...a,
          distance: calculateDistance(
            userLocation.lat,
            userLocation.lng,
            a.latitude as number,
            a.longitude as number
          ),
        }) as NearbyActivity)
        .filter(a => typeof a.distance === 'number' && a.distance <= maxDistance)
        .sort((a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity));

      setNearbyActivities(activitiesWithDistance);
    } catch (err) {
      console.error('Error fetching nearby activities:', err);
      setError('Failed to fetch nearby activities');
    } finally {
      setLoading(false);
    }
  };

  return {
    nearbyActivities,
    userLocation,
    loading,
    error,
    refetch: fetchNearbyActivities,
  };
};
