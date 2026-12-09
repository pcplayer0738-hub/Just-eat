import { Alert } from 'react-native';
import { errMsg } from '@justeat/shared';
import { supabase } from './supabase';

export const setStatus = async (id: string, status: string, reason?: string) => {
  const { error } = await supabase.rpc('update_order_status', { p_order_id: id, p_status: status, p_reason: reason ?? null });
  if (error) Alert.alert('Could not update order', errMsg(error));
};
export const reject = (id: string) => Alert.alert('Reject order', 'Why?', [{ text: 'Too busy', onPress: () => setStatus(id, 'rejected', 'Restaurant is too busy') }, { text: 'Item unavailable', onPress: () => setStatus(id, 'rejected', 'An item is unavailable') }, { text: 'Cancel', style: 'cancel' }]);

