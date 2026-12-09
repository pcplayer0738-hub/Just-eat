import { Alert } from 'react-native';
import { supabase } from './supabase';

/** Cart lives in the database so the server can price the order. One restaurant per cart. */
export async function changeCartQty(restaurantId: string, foodItemId: string, delta: number) {
  const { data: u } = await supabase.auth.getUser();
  const uid = u.user!.id;
  let { data: cart } = await supabase.from('carts').select('id, restaurant_id').eq('customer_id', uid).maybeSingle();
  if (cart && cart.restaurant_id !== restaurantId) {
    const ok = await new Promise<boolean>((res) => Alert.alert('Start a new cart?', 'Your cart has items from another restaurant.', [{ text: 'Keep', onPress: () => res(false) }, { text: 'Replace', style: 'destructive', onPress: () => res(true) }]));
    if (!ok) return;
    await supabase.from('carts').delete().eq('id', cart.id); cart = null;
  }
  if (!cart) {
    const { data, error } = await supabase.from('carts').insert({ customer_id: uid, restaurant_id: restaurantId }).select('id, restaurant_id').single();
    if (error) throw error; cart = data;
  }
  const { data: line } = await supabase.from('cart_items').select('id, quantity').eq('cart_id', cart.id).eq('food_item_id', foodItemId).maybeSingle();
  const qty = (line?.quantity ?? 0) + delta;
  if (qty <= 0) { if (line) await supabase.from('cart_items').delete().eq('id', line.id); }
  else if (line) await supabase.from('cart_items').update({ quantity: Math.min(qty, 50) }).eq('id', line.id);
  else await supabase.from('cart_items').insert({ cart_id: cart.id, food_item_id: foodItemId, quantity: 1 });
}
