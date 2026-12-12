import { useCallback, useState } from 'react';
import { DEFAULT_CENTER } from '../utils/constants';

export function useGeolocation() {
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState('');

  const locate = useCallback(() => {
    return new Promise((resolve) => {
      if (!navigator.geolocation) {
        setGeoError('Browser geolocation unavailable. Centered on North Campus.');
        resolve({ lat: DEFAULT_CENTER.lat, lng: DEFAULT_CENTER.lng, fallback: true });
        return;
      }

      setLocating(true);
      setGeoError('');

      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setLocating(false);
          resolve({
            lat: Number(pos.coords.latitude.toFixed(6)),
            lng: Number(pos.coords.longitude.toFixed(6)),
            fallback: false,
          });
        },
        () => {
          setLocating(false);
          setGeoError('Location permission denied — centered on default campus coordinates.');
          resolve({ lat: DEFAULT_CENTER.lat, lng: DEFAULT_CENTER.lng, fallback: true });
        },
        { enableHighAccuracy: true, timeout: 8000, maximumAge: 30000 }
      );
    });
  }, []);

  return { locate, locating, geoError };
}
