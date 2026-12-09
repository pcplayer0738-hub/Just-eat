import type { Supa } from '../lib/supabase';

export type PayResult = { status: 'pending' | 'paid' | 'failed' | 'cancelled'; reason?: string };
/** Implement this interface for any gateway (Razorpay, Stripe, Cashfree...). */
export interface PaymentProvider {
  readonly id: string;
  /** Collect payment for an existing order. The final 'paid' state is ALWAYS written by the server webhook, never by the app. */
  pay(orderId: string): Promise<PayResult>;
}

export const codProvider: PaymentProvider = {
  id: 'cod',
  // Nothing to collect now: the delivery partner confirms cash on delivery, and the server marks it paid.
  pay: async () => ({ status: 'pending' }),
};

/**
 * Razorpay wiring. Needs: Edge Functions `create-payment` and `payment-webhook` deployed with RAZORPAY_* secrets,
 * plus `react-native-razorpay` in a development build (not Expo Go). `checkout` opens the native sheet.
 */
export function razorpayProvider(supabase: Supa, checkout: (opts: { keyId: string; providerOrderId: string; amount: number; currency: string }) => Promise<boolean>): PaymentProvider {
  return {
    id: 'razorpay',
    async pay(orderId) {
      const { data, error } = await supabase.functions.invoke('create-payment', { body: { orderId } });
      if (error || !data?.providerOrderId) return { status: 'failed', reason: data?.error ?? 'payment_provider_not_configured' };
      const ok = await checkout(data);
      return ok ? { status: 'pending' } : { status: 'cancelled' }; // webhook flips to paid/failed
    },
  };
}
