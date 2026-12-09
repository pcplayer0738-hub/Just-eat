import { useEffect } from 'react';
import * as Location from 'expo-location';
import { supabase } from './supabase';

/** While online, push the partner's position every ~10s so customers see the rider on the map. Foreground only (see README for background tracking). */
export function useTrackLocation(on: boolean) {
  useEffect(() => {
    if (!on) return;
    let sub: Location.LocationSubscription | undefined; let cancelled = false;
    (async () => {
      const perm = await Location.requestForegroundPermissionsAsync(); if (!perm.granted || cancelled) return;
      const { data: u } = await supabase.auth.getUser();
      sub = await Location.watchPositionAsync({ accuracy: Location.Accuracy.Balanced, timeInterval: 10000, distanceInterval: 25 }, (pos) => {
        supabase.from('delivery_partners').update({ current_lat: pos.coords.latitude, current_lng: pos.coords.longitude, location_updated_at: new Date().toISOString() }).eq('id', u.user!.id).then(() => {});
      });
    })();
    return () => { cancelled = true; sub?.remove(); };
  }, [on]);
}
export const mapsLink = (lat: number, lng: number) => `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=driving`;
