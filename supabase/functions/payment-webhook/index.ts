// Razorpay webhook: the ONLY place an online payment becomes 'paid' or 'failed'.
// Secrets: RAZORPAY_WEBHOOK_SECRET. Deploy with --no-verify-jwt and add the URL in the Razorpay dashboard.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

Deno.serve(async (req) => {
  const secret = Deno.env.get('RAZORPAY_WEBHOOK_SECRET');
  if (!secret) return new Response('not configured', { status: 501 });
  const raw = await req.text();
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = Array.from(new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(raw))))
    .map((b) => b.toString(16).padStart(2, '0')).join('');
  if (sig !== req.headers.get('x-razorpay-signature')) return new Response('bad signature', { status: 401 });
  const evt = JSON.parse(raw);
  const entity = evt?.payload?.payment?.entity;
  if (!entity?.order_id) return new Response('ignored');
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  if (evt.event === 'payment.captured')
    await admin.from('payments').update({ status: 'paid', paid_at: new Date().toISOString() }).eq('provider_ref', entity.order_id).eq('status', 'pending');
  else if (evt.event === 'payment.failed')
    await admin.from('payments').update({ status: 'failed', failure_reason: entity.error_description ?? 'failed' }).eq('provider_ref', entity.order_id).eq('status', 'pending');
  return new Response('ok');
});
