import { createSupabase } from '@justeat/shared';

export const supabase = createSupabase(process.env.EXPO_PUBLIC_SUPABASE_URL, process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY);
