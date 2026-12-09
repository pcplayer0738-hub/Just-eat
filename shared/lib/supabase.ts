import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

/** Each app calls this once with its own EXPO_PUBLIC_* env values. Only the public anon key belongs in the app. */
export function createSupabase(url?: string, anonKey?: string) {
  if (!url || !anonKey) throw new Error('Missing EXPO_PUBLIC_SUPABASE_URL or EXPO_PUBLIC_SUPABASE_ANON_KEY. Copy .env.example to .env');
  return createClient(url, anonKey, { auth: { storage: AsyncStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false } });
}
export type Supa = ReturnType<typeof createSupabase>;
