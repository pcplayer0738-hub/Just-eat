import { useEffect } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AppNotification, Card, EmptyState, H1, Muted, Screen, timeAgo, useLiveQuery, useTheme } from '@justeat/shared';
import { supabase } from '../lib/supabase';

export default function Notifications() {
  const t = useTheme(); const router = useRouter();
  const { data } = useLiveQuery(supabase, async () => ((await supabase.from('notifications').select('*').order('created_at', { ascending: false }).limit(50)).data ?? []) as AppNotification[], [{ table: 'notifications' }]);
  useEffect(() => { supabase.from('notifications').update({ read_at: new Date().toISOString() }).is('read_at', null).then(() => {}); }, []);
  return <Screen><FlatList contentContainerStyle={{ padding: 16 }} data={data ?? []} keyExtractor={(n) => n.id}
    ListHeaderComponent={<View><Pressable onPress={() => router.back()}><Text style={{ color: t.primary, fontWeight: '700' }}>‹ Back</Text></Pressable><H1>Notifications</H1></View>}
    ListEmptyComponent={<EmptyState icon="🔔" title="You're all caught up" />}
    renderItem={({ item: n }) => <Card onPress={n.data?.order_id ? () => router.push(`/order/${n.data!.order_id}`) : undefined}><Text style={{ color: t.text, fontWeight: n.read_at ? '500' : '800' }}>{n.title}</Text><Muted>{n.body}</Muted><Muted>{timeAgo(n.created_at)}</Muted></Card>} /></Screen>;
}
