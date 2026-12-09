export const inr = (n: number | string) => '₹' + Math.round(Number(n)).toLocaleString('en-IN');

export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const r = Math.PI / 180, dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}
export const etaMinutes = (km: number, kmh = 25) => Math.ceil((km / kmh) * 60) + 3;

export const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim());
export const isPhone = (s: string) => /^\+?[0-9]{10,13}$/.test(s.replace(/\s/g, ''));
export const isUpi = (s: string) => /^[a-zA-Z0-9.\-_]{2,}@[a-zA-Z]{2,}$/.test(s.trim());
export const isIfsc = (s: string) => /^[A-Z]{4}0[A-Z0-9]{6}$/.test(s.trim().toUpperCase());
export const timeAgo = (iso: string) => {
  const m = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : new Date(iso).toLocaleDateString();
};
/** Turn Supabase/Postgres errors into text safe to show users. */
export const errMsg = (e: unknown): string => {
  const m = (e as { message?: string })?.message ?? 'Something went wrong';
  return m.length > 140 ? 'Something went wrong. Please try again.' : m;
};
