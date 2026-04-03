import { useEffect, useRef } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { MapPin } from 'lucide-react';

interface ActivityMapProps {
  latitude?: number | null;
  longitude?: number | null;
  location: string;
  title: string;
}

const ActivityMap = ({ latitude, longitude, location, title }: ActivityMapProps) => {
  const mapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Check if coordinates are available
    if (!latitude || !longitude || !mapRef.current) {
      return;
    }

    // Load Google Maps script dynamically
    const loadGoogleMaps = () => {
      if (typeof window.google !== 'undefined') {
        initMap();
        return;
      }

      const script = document.createElement('script');
      script.src = `https://maps.googleapis.com/maps/api/js?key=AIzaSyBFw0Qbyq9zTFTd-tUY6dZWTgaQzuU17R8&libraries=places`;
      script.async = true;
      script.defer = true;
      script.onload = initMap;
      document.head.appendChild(script);
    };

    const initMap = () => {
      if (!mapRef.current || typeof window.google === 'undefined') return;

      const position = { lat: Number(latitude), lng: Number(longitude) };
      
      const map = new window.google.maps.Map(mapRef.current, {
        zoom: 15,
        center: position,
        disableDefaultUI: false,
        zoomControl: true,
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: true,
      });

      // Add marker for activity location
      new window.google.maps.Marker({
        position,
        map,
        title: title,
        icon: {
          path: window.google.maps.SymbolPath.CIRCLE,
          fillColor: '#FF6B6B',
          fillOpacity: 1,
          strokeColor: '#fff',
          strokeWeight: 2,
          scale: 10,
        },
      });

      // Optional: Search for nearby community hubs
      const service = new window.google.maps.places.PlacesService(map);
      service.nearbySearch(
        {
          location: position,
          radius: 2000, // 2km radius
          type: 'park',
          keyword: 'community center',
        },
        (results, status) => {
          if (status === window.google.maps.places.PlacesServiceStatus.OK && results) {
            results.forEach((place) => {
              if (place.geometry?.location) {
                new window.google.maps.Marker({
                  position: place.geometry.location,
                  map,
                  title: place.name,
                  icon: {
                    url: 'https://maps.google.com/mapfiles/kml/paddle/grn-circle.png',
                    scaledSize: new window.google.maps.Size(30, 30),
                  },
                });
              }
            });
          }
        }
      );
    };

    loadGoogleMaps();
  }, [latitude, longitude, title]);

  // If no coordinates, show location text only
  if (!latitude || !longitude) {
    return (
      <Card className="card-glass">
        <CardContent className="p-6">
          <div className="flex items-center gap-3 text-muted-foreground">
            <MapPin className="w-5 h-5 text-cause-orange" />
            <div>
              <p className="text-sm font-medium">Location</p>
              <p className="text-base">{location}</p>
            </div>
          </div>
          <p className="text-xs text-muted-foreground mt-4">
            📍 Tip: Enable location services when creating activities to show a map
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="card-glass overflow-hidden">
      <CardContent className="p-0">
        <div 
          ref={mapRef} 
          className="w-full h-[300px] md:h-[400px]"
          style={{ minHeight: '300px' }}
        />
        <div className="p-4 bg-background/50 backdrop-blur-sm">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <MapPin className="w-4 h-4 text-cause-orange" />
            <span>{location}</span>
          </div>
          <p className="text-xs text-muted-foreground mt-2">
            🟢 Nearby community hubs shown in green
          </p>
        </div>
      </CardContent>
    </Card>
  );
};

export default ActivityMap;

// Extend Window interface for TypeScript
declare global {
  interface Window {
    google: any;
  }
}

export {};
