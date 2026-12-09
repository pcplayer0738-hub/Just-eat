import { Alert, FlatList, Switch, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Button, Card, EmptyState, ErrorState, FoodItem, H1, Muted, Screen, SkeletonList, errMsg, inr, useLiveQuery, useTheme } from '@justeat/shared';
import { supabase } from '../../lib/supabase';
import { useRestaurant } from '../../lib/useRestaurant';

export default function Menu() {
  const t = useTheme(); const r = useRestaurant(); const router = useRouter();
  const { data, error, loading, refresh } = useLiveQuery(supabase, async () => {
    const { data, error } = await supabase.from('food_items').select('*').eq('restaurant_id', r.id).order('name'); if (error) throw error; return data as FoodItem[];
  }, [{ table: 'food_items', filter: `restaurant_id=eq.${r.id}` }]);
  const del = (f: FoodItem) => Alert.alert('Delete dish?', f.name, [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: async () => { const { error } = await supabase.from('food_items').delete().eq('id', f.id); if (error) Alert.alert('Could not delete', errMsg(error)); } }]);
  return <Screen><FlatList contentContainerStyle={{ padding: 16 }} data={data ?? []} keyExtractor={(f) => f.id}
    ListHeaderComponent={<View><H1>Menu</H1><Button title="＋ Add food" onPress={() => router.push('/food/new')} /><Button title="Manage categories" variant="soft" onPress={() => router.push('/categories')} /></View>}
    ListEmptyComponent={loading ? <SkeletonList /> : error ? <ErrorState message={error} onRetry={refresh} /> : <EmptyState icon="📋" title="Your menu is empty" hint="Add your first dish to start receiving orders." />}
    renderItem={({ item: f }) => <Card onPress={() => router.push(`/food/${f.id}`)}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <View style={{ flex: 1 }}><Text style={{ color: t.text, fontWeight: '700' }}>{f.is_veg ? '🟢' : '🔴'} {f.name}</Text><Muted>{inr(f.price)}</Muted></View>
      <View style={{ alignItems: 'center' }}><Switch value={f.is_available} onValueChange={(v) => supabase.from('food_items').update({ is_available: v }).eq('id', f.id).then(() => {})} trackColor={{ true: t.primary }} /><Muted>{f.is_available ? 'Available' : 'Sold out'}</Muted></View>
      <Button title="🗑️" variant="soft" onPress={() => del(f)} /></View></Card>} /></Screen>;
}
