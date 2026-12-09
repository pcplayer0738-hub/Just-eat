import { useState } from 'react';
import { Alert, Pressable, Text, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Button, H1, Screen, errMsg, useTheme } from '@justeat/shared';
import { supabase } from '../../lib/supabase';

export default function Review() {
  const { orderId } = useLocalSearchParams<{ orderId: string }>(); const t = useTheme(); const router = useRouter();
  const [rating, setRating] = useState(5); const [comment, setComment] = useState(''); const [busy, setBusy] = useState(false);
  async function submit() {
    setBusy(true);
    try {
      const { data: o, error: e1 } = await supabase.from('orders').select('restaurant_id, customer_id').eq('id', orderId).single(); if (e1) throw e1;
      const { error } = await supabase.from('reviews').insert({ order_id: orderId, customer_id: o.customer_id, restaurant_id: o.restaurant_id, rating, comment: comment.trim() || null });
      if (error) throw error; router.back();
    } catch (e) { Alert.alert('Could not submit review', errMsg(e)); } finally { setBusy(false); }
  }
  return <Screen><View style={{ padding: 16 }}><H1>Rate your order</H1>
    <View style={{ flexDirection: 'row', gap: 8, marginVertical: 12 }}>{[1, 2, 3, 4, 5].map((n) => <Pressable key={n} onPress={() => setRating(n)}><Text style={{ fontSize: 38 }}>{n <= rating ? '⭐' : '☆'}</Text></Pressable>)}</View>
    <TextInput value={comment} onChangeText={setComment} multiline placeholder="Tell others what you liked" placeholderTextColor={t.muted} style={{ backgroundColor: t.card, color: t.text, borderRadius: 14, padding: 14, minHeight: 100, borderWidth: 1, borderColor: t.border, marginBottom: 12 }} />
    <Button title="Submit review" onPress={submit} loading={busy} /></View></Screen>;
}
