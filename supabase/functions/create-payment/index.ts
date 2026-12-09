// Creates a Razorpay order for an online-payment order. Requires secrets:
// RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET (set with `supabase secrets set`).
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

Deno.serve(async (req) => {
  try {
    const keyId = Deno.env.get('RAZORPAY_KEY_ID'), keySecret = Deno.env.get('RAZORPAY_KEY_SECRET');
    if (!keyId || !keySecret) return json({ error: 'payment_provider_not_configured' }, 501);
    const url = Deno.env.get('SUPABASE_URL')!;
    const asUser = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } } });
    const { orderId } = await req.json();
    // RLS guarantees the caller can only read their own order's payment
    const { data: pay, error } = await asUser.from('payments').select('id, amount, method, status, order_id').eq('order_id', orderId).single();
    if (error || !pay) return json({ error: 'order_not_found' }, 404);
    if (pay.method !== 'online' || pay.status !== 'pending') return json({ error: 'payment_not_payable' }, 400);
    const res = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Basic ' + btoa(`${keyId}:${keySecret}`) },
      body: JSON.stringify({ amount: Math.round(Number(pay.amount) * 100), currency: 'INR', receipt: orderId.slice(0, 40) }),
    });
    const rz = await res.json();
    if (!res.ok) return json({ error: 'provider_error', detail: rz?.error?.description }, 502);
    const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    await admin.from('payments').update({ provider_ref: rz.id }).eq('id', pay.id);
    return json({ keyId, providerOrderId: rz.id, amount: rz.amount, currency: rz.currency });
  } catch (e) { return json({ error: String(e) }, 500); }
});
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { 'Content-Type': 'application/json' } });
