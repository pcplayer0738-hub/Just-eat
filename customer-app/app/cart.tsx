import { useState } from 'react';
import { Alert, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Address, Button, Card, EmptyState, H1, Muted, PaymentMethod, Screen, SkeletonList, errMsg, inr, useLiveQuery, useTheme } from '@justeat/shared';
import { supabase } from '../lib/supabase';
import { changeCartQty } from '../lib/cart';
import { providerFor } from '../lib/payments';

export default function Cart() {
  const t = useTheme(); const router = useRouter();
  const [addrId, setAddrId] = useState<string | null>(null); const [method, setMethod] = useState<PaymentMethod>('cod');
  const [code, setCode] = useState(''); const [coupon, setCoupon] = useState<{ code: string; discount: number } | null>(null); const [busy, setBusy] = useState(false);
  const { data, loading, refresh } = useLiveQuery(supabase, async () => {
    const [c, a] = await Promise.all([
      supabase.from('carts').select('restaurant_id, restaurants(name, delivery_fee, min_order), cart_items(quantity, food_items(id, name, price))').maybeSingle(),
      supabase.from('addresses').select('*').order('is_default', { ascending: false }),
    ]);
    return { cart: c.data as any, addresses: (a.data ?? []) as Address[] };
  }, [{ table: 'cart_items' }, { table: 'addresses' }]);
  const lines: { q: number; f: { id: string; name: string; price: number } }[] = (data?.cart?.cart_items ?? []).map((x: any) => ({ q: x.quantity, f: x.food_items }));
  const sub = lines.reduce((a, l) => a + l.f.price * l.q, 0); const fee = Number(data?.cart?.restaurants?.delivery_fee ?? 0);
  const discount = coupon?.discount ?? 0; const total = Math.max(0, sub - discount) + fee;
  const selected = addrId ?? data?.addresses[0]?.id ?? null;

  async function applyCoupon() {
    const { data: c } = await supabase.from('coupons').select('*').ilike('code', code.trim()).maybeSingle();
    if (!c || sub < c.min_order) return Alert.alert('Coupon not valid', c ? `Needs a minimum order of ${inr(c.min_order)}` : 'Check the code and try again');
    const d = c.type === 'percent' ? Math.min(Math.round(sub * c.value) / 100, c.max_discount ?? sub) : Math.min(c.value, sub);
    setCoupon({ code: c.code, discount: d }); // preview only: the server recalculates everything on checkout
  }
  async function placeOrder() {
    if (!selected) return Alert.alert('Add a delivery address first', undefined, [{ text: 'Add address', onPress: () => router.push('/addresses') }, { text: 'Cancel' }]);
    setBusy(true);
    try {
      const { data: id, error } = await supabase.rpc('place_order', { p_restaurant_id: data!.cart.restaurant_id, p_address_id: selected, p_payment_method: method, p_coupon_code: coupon?.code ?? null, p_notes: null });
      if (error) throw error;
      const res = await providerFor(method).pay(id as string);
      if (res.status === 'failed' || res.status === 'cancelled') Alert.alert('Payment not completed', res.reason === 'payment_provider_not_configured' ? 'Online payments are not configured yet. Your order is placed with payment pending.' : 'Your order is placed with payment pending. You can retry from the order page.');
      router.replace(`/order/${id}`);
    } catch (e) { Alert.alert('Could not place order', errMsg(e)); } finally { setBusy(false); }
  }
  const pick = (on: boolean) => ({ borderWidth: 2, borderColor: on ? t.primary : 'transparent' });
  return <Screen><ScrollView contentContainerStyle={{ padding: 16 }}>
    <Pressable onPress={() => router.back()}><Text style={{ color: t.primary, fontWeight: '700' }}>‹ Close</Text></Pressable><H1>Your cart</H1>
    {loading ? <SkeletonList n={3} /> : !lines.length ? <EmptyState icon="🛍️" title="Your cart is empty" hint="Add something delicious from a restaurant." /> : <>
      <Muted style={{ marginBottom: 8 }}>from {data.cart.restaurants.name}</Muted>
      {lines.map((l) => <Card key={l.f.id}><View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flex: 1 }}><Text style={{ color: t.text, fontWeight: '700' }}>{l.f.name}</Text><Muted>{inr(l.f.price)}</Muted></View>
        <Pressable onPress={async () => { await changeCartQty(data.cart.restaurant_id, l.f.id, -1); refresh(); }}><Text style={{ fontSize: 26, color: t.primary }}>−</Text></Pressable><Text style={{ color: t.text, marginHorizontal: 10, fontWeight: '700' }}>{l.q}</Text>
        <Pressable onPress={async () => { await changeCartQty(data.cart.restaurant_id, l.f.id, 1); refresh(); }}><Text style={{ fontSize: 26, color: t.primary }}>+</Text></Pressable></View></Card>)}
      <Text style={{ color: t.text, fontWeight: '700', marginVertical: 8 }}>Deliver to</Text>
      {data.addresses.length ? data.addresses.map((a) => <Card key={a.id} onPress={() => setAddrId(a.id)} style={pick(selected === a.id)}><Text style={{ color: t.text, fontWeight: '700' }}>{a.label}</Text><Muted>{a.line1}, {a.city}</Muted></Card>) : null}
      <Button title="Manage addresses" variant="soft" onPress={() => router.push('/addresses')} />
      <Text style={{ color: t.text, fontWeight: '700', marginVertical: 8 }}>Coupon</Text>
      <View style={{ flexDirection: 'row', gap: 8 }}><TextInput value={code} onChangeText={setCode} autoCapitalize="characters" placeholder="Enter code" placeholderTextColor={t.muted} style={{ flex: 1, backgroundColor: t.card, color: t.text, borderRadius: 14, padding: 12, borderWidth: 1, borderColor: t.border }} /><Button title="Apply" variant="soft" onPress={applyCoupon} /></View>
      {coupon && <Muted>{coupon.code} applied: −{inr(coupon.discount)}</Muted>}
      <Text style={{ color: t.text, fontWeight: '700', marginVertical: 8 }}>Payment</Text>
      {([['cod', '💵 Cash on delivery'], ['online', '📱 Pay online (UPI / card)']] as const).map(([m, label]) => <Card key={m} onPress={() => setMethod(m)} style={pick(method === m)}><Text style={{ color: t.text, fontWeight: '600' }}>{label}</Text></Card>)}
      <Card><View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Muted>Subtotal</Muted><Text style={{ color: t.text }}>{inr(sub)}</Text></View>
        {discount > 0 && <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Muted>Discount</Muted><Text style={{ color: t.success }}>−{inr(discount)}</Text></View>}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Muted>Delivery fee</Muted><Text style={{ color: t.text }}>{inr(fee)}</Text></View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}><Text style={{ color: t.text, fontWeight: '800', fontSize: 17 }}>Total</Text><Text style={{ color: t.text, fontWeight: '800', fontSize: 17 }}>{inr(total)}</Text></View></Card>
      <Button title={`Place order · ${inr(total)}`} onPress={placeOrder} loading={busy} />
    </>}
  </ScrollView></Screen>;
}
