import { codProvider, razorpayProvider, type PaymentMethod, type PaymentProvider } from '@justeat/shared';
import { supabase } from './supabase';

/**
 * Online payments need the Razorpay native SDK (react-native-razorpay, development build only).
 * Until it is installed this returns false, so the order stays "payment pending" and nothing is faked.
 */
const openRazorpayCheckout = async (_o: { keyId: string; providerOrderId: string; amount: number; currency: string }) => false;

export const providerFor = (m: PaymentMethod): PaymentProvider => (m === 'cod' ? codProvider : razorpayProvider(supabase, openRazorpayCheckout));
