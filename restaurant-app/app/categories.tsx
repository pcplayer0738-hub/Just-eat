import { useState } from 'react';
import { Alert, FlatList, Pressable, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Button, Card, Category, EmptyState, H1, Screen, errMsg, useLiveQuery, useTheme } from '@justeat/shared';
import { supabase } from '../lib/supabase';
import { useRestaurant } from '../lib/useRestaurant';

export default function Categories() {
  const t = useTheme(); const r = useRestaurant(); const router = useRouter(); const [name, setName] = useState('');
  const { data, refresh } = useLiveQuery(supabase, async () => ((await supabase.from('food_categories').select('*').eq('restaurant_id', r.id).order('sort_order')).data ?? []) as Category[], [{ table: 'food_categories' }]);
  async function add() { if (name.trim().length < 2) return; const { error } = await supabase.from('food_categories').insert({ restaurant_id: r.id, name: name.trim(), sort_order: (data?.length ?? 0) + 1 }); if (error) Alert.alert('Could not add', errMsg(error)); else { setName(''); refresh(); } }
  return <Screen><FlatList contentContainerStyle={{ padding: 16 }} data={data ?? []} keyExtractor={(c) => c.id}
    ListHeaderComponent={<View><Pressable onPress={() => router.back()}><Text style={{ color: t.primary, fontWeight: '700' }}>‹ Back</Text></Pressable><H1>Categories</H1>
      <TextInput value={name} onChangeText={setName} placeholder="New category" placeholderTextColor={t.muted} style={{ backgroundColor: t.card, color: t.text, borderRadius: 14, padding: 14, marginBottom: 8, borderWidth: 1, borderColor: t.border }} /><Button title="Add category" onPress={add} /></View>}
    ListEmptyComponent={<EmptyState icon="🗂️" title="No custom categories" hint="Global categories like Burgers and Pizza are always available." />}
    renderItem={({ item: c }) => <Card><View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><Text style={{ color: t.text, fontWeight: '700' }}>{c.name}</Text><Button title="Delete" variant="soft" onPress={async () => { await supabase.from('food_categories').delete().eq('id', c.id); refresh(); }} /></View></Card>} /></Screen>;
}
