import { FlatList, Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Card, EmptyState, H1, Muted, Screen, timeAgo, useLiveQuery, useTheme } from '@justeat/shared';
import { supabase } from '../lib/supabase';
import { useRestaurant } from '../lib/useRestaurant';

type Rev = { id: string; rating: number; comment: string | null; created_at: string };
export default function Reviews() {
  const t = useTheme(); const r = useRestaurant(); const router = useRouter();
  const { data } = useLiveQuery(supabase, async () => ((await supabase.from('reviews').select('id, rating, comment, created_at').eq('restaurant_id', r.id).order('created_at', { ascending: false })).data ?? []) as Rev[], [{ table: 'reviews' }]);
  return <Screen><FlatList contentContainerStyle={{ padding: 16 }} data={data ?? []} keyExtractor={(x) => x.id}
    ListHeaderComponent={<View><Pressable onPress={() => router.back()}><Text style={{ color: t.primary, fontWeight: '700' }}>‹ Back</Text></Pressable><H1>Reviews · ⭐ {r.rating_count ? r.rating_avg : 'New'}</H1></View>}
    ListEmptyComponent={<EmptyState icon="⭐" title="No reviews yet" />}
    renderItem={({ item: v }) => <Card><Text style={{ color: t.text }}>{'⭐'.repeat(v.rating)}</Text><Text style={{ color: t.text }}>{v.comment}</Text><Muted>{timeAgo(v.created_at)}</Muted></Card>} /></Screen>;
}
