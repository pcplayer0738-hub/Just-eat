import { useEffect, useState } from 'react';
import { Alert, Image, Pressable, ScrollView, Switch, Text, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Button, Category, H1, Muted, Screen, errMsg, useTheme } from '@justeat/shared';
import { supabase } from '../../lib/supabase';
import { useRestaurant } from '../../lib/useRestaurant';

export default function FoodForm() {
  const { id } = useLocalSearchParams<{ id: string }>(); const t = useTheme(); const r = useRestaurant(); const router = useRouter(); const isNew = id === 'new';
  const [f, setF] = useState({ name: '', description: '', price: '', is_veg: true, is_available: true, category_id: null as string | null, image_url: null as string | null });
  const [cats, setCats] = useState<Category[]>([]); const [busy, setBusy] = useState(false);
  useEffect(() => {
    supabase.from('food_categories').select('*').or(`restaurant_id.is.null,restaurant_id.eq.${r.id}`).order('sort_order').then(({ data }) => setCats((data ?? []) as Category[]));
    if (!isNew) supabase.from('food_items').select('*').eq('id', id).single().then(({ data }) => data && setF({ name: data.name, description: data.description ?? '', price: String(data.price), is_veg: data.is_veg, is_available: data.is_available, category_id: data.category_id, image_url: data.image_url }));
  }, [id, isNew, r.id]);
  async function pick() {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7, allowsEditing: true, aspect: [4, 3] });
    if (res.canceled) return; setBusy(true);
    try {
      const { data: u } = await supabase.auth.getUser(); const path = `${u.user!.id}/${Date.now()}.jpg`;
      const buf = await (await fetch(res.assets[0].uri)).arrayBuffer();
      const { error } = await supabase.storage.from('food-images').upload(path, buf, { contentType: 'image/jpeg' }); if (error) throw error;
      setF((p) => ({ ...p, image_url: supabase.storage.from('food-images').getPublicUrl(path).data.publicUrl }));
    } catch (e) { Alert.alert('Upload failed', errMsg(e)); } finally { setBusy(false); }
  }
  async function save() {
    const price = parseFloat(f.price);
    if (f.name.trim().length < 2 || !(price > 0)) return Alert.alert('Enter a dish name and a price above 0');
    setBusy(true);
    const row = { restaurant_id: r.id, name: f.name.trim(), description: f.description.trim() || null, price, is_veg: f.is_veg, is_available: f.is_available, category_id: f.category_id, image_url: f.image_url };
    const { error } = isNew ? await supabase.from('food_items').insert(row) : await supabase.from('food_items').update(row).eq('id', id);
    setBusy(false); if (error) Alert.alert('Could not save', errMsg(error)); else router.back();
  }
  const input = { backgroundColor: t.card, color: t.text, borderRadius: 14, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: t.border } as const;
  return <Screen><ScrollView contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled">
    <Pressable onPress={() => router.back()}><Text style={{ color: t.primary, fontWeight: '700' }}>‹ Back</Text></Pressable><H1>{isNew ? 'Add food' : 'Edit food'}</H1>
    {f.image_url ? <Image source={{ uri: f.image_url }} style={{ height: 170, borderRadius: 16, marginBottom: 8 }} /> : null}
    <Button title={f.image_url ? 'Change photo' : '📷 Add photo from gallery'} variant="soft" onPress={pick} loading={busy} />
    <TextInput style={input} placeholder="Dish name" placeholderTextColor={t.muted} value={f.name} onChangeText={(v) => setF({ ...f, name: v })} />
    <TextInput style={input} placeholder="Description" multiline placeholderTextColor={t.muted} value={f.description} onChangeText={(v) => setF({ ...f, description: v })} />
    <TextInput style={input} placeholder="Price (₹)" keyboardType="decimal-pad" placeholderTextColor={t.muted} value={f.price} onChangeText={(v) => setF({ ...f, price: v })} />
    <Muted style={{ marginBottom: 6 }}>Category</Muted>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>{cats.map((c) => <Pressable key={c.id} onPress={() => setF({ ...f, category_id: f.category_id === c.id ? null : c.id })} style={{ paddingVertical: 8, paddingHorizontal: 14, borderRadius: 20, backgroundColor: f.category_id === c.id ? t.primary : t.card }}><Text style={{ color: f.category_id === c.id ? '#fff' : t.text }}>{c.icon} {c.name}</Text></Pressable>)}</View>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}><Text style={{ color: t.text }}>Vegetarian</Text><Switch value={f.is_veg} onValueChange={(v) => setF({ ...f, is_veg: v })} trackColor={{ true: t.primary }} /></View>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 }}><Text style={{ color: t.text }}>Available now</Text><Switch value={f.is_available} onValueChange={(v) => setF({ ...f, is_available: v })} trackColor={{ true: t.primary }} /></View>
    <Button title="Save" onPress={save} loading={busy} />
  </ScrollView></Screen>;
}
