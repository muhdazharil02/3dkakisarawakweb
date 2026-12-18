/**
 * 3DKaki Sarawak — Cloudflare Worker Blueprint for HitPay Payment Gateway (Malaysia MYR)
 *
 * Ready to deploy once your HitPay Malaysia merchant account is approved.
 * Secrets (set via `wrangler secret put`, NEVER hardcode):
 *   - HITPAY_API_KEY        (from HitPay Dashboard -> Settings -> API Keys)
 *   - HITPAY_WEBHOOK_SALT   (from HitPay Dashboard -> Developers -> Webhooks)
 *   - HITPAY_ENV            ("sandbox" or "live")
 */

const ALLOWED_ORIGINS = [
  'https://www.3dkakisarawak.com',
  'https://3dkakisarawak.com',
  'https://dkakisarawak.web.app',
  'https://dkakisarawak.firebaseapp.com',
  'https://muhdazharil02.github.io',
];

function corsHeaders(origin) {
  const allow = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
  return {
    'Access-Control-Allow-Origin': allow,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  };
}

async function verifyHitPayHmac(rawBody, signatureHex, salt) {
  if (!rawBody || !signatureHex || !salt) return false;
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(salt),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sigBuf = await crypto.subtle.sign('HMAC', key, enc.encode(rawBody));
  const computedHex = Array.from(new Uint8Array(sigBuf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  if (computedHex.length !== signatureHex.length) return false;
  let diff = 0;
  for (let i = 0; i < computedHex.length; i++) {
    diff |= computedHex.charCodeAt(i) ^ signatureHex.toLowerCase().charCodeAt(i);
  }
  return diff === 0;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get('Origin') || '';

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }

    const hitpayBase =
      env.HITPAY_ENV === 'live'
        ? 'https://api.hit-pay.com/v1'
        : 'https://api.sandbox.hit-pay.com/v1';

    // 1. POST /api/create-payment — Create a HitPay Payment Request in MYR
    if (request.method === 'POST' && url.pathname === '/api/create-payment') {
      try {
        const body = await request.json();
        const { orderId, amount, customerName, customerEmail, customerPhone, redirectUrl } = body || {};
        if (!orderId || !amount || Number(amount) <= 0 || !customerEmail) {
          return new Response(JSON.stringify({ error: 'Missing required payment fields.' }), {
            status: 400,
            headers: { 'Content-Type': 'application/json', ...corsHeaders(origin) },
          });
        }

        const form = new URLSearchParams();
        form.set('amount', Number(amount).toFixed(2));
        form.set('currency', 'MYR');
        form.set('reference_number', String(orderId));
        form.set('name', String(customerName || 'Customer'));
        form.set('email', String(customerEmail));
        if (customerPhone) form.set('phone', String(customerPhone));
        form.set('purpose', '3DKaki Sarawak Order ' + orderId);
        form.set('redirect_url', redirectUrl || 'https://dkakisarawak.web.app/track-order.html?id=' + encodeURIComponent(orderId));
        form.set('webhook', url.origin + '/api/hitpay-webhook');

        const hpRes = await fetch(hitpayBase + '/payment-requests', {
          method: 'POST',
          headers: {
            'X-BUSINESS-API-KEY': env.HITPAY_API_KEY,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: form.toString(),
        });

        const hpData = await hpRes.json();
        if (!hpRes.ok) {
          return new Response(JSON.stringify({ error: 'HitPay error', details: hpData }), {
            status: hpRes.status,
            headers: { 'Content-Type': 'application/json', ...corsHeaders(origin) },
          });
        }

        return new Response(
          JSON.stringify({
            paymentRequestId: hpData.id,
            checkoutUrl: hpData.url,
            status: hpData.status,
          }),
          {
            status: 200,
            headers: { 'Content-Type': 'application/json', ...corsHeaders(origin) },
          }
        );
      } catch (err) {
        return new Response(JSON.stringify({ error: String(err.message || err) }), {
          status: 500,
          headers: { 'Content-Type': 'application/json', ...corsHeaders(origin) },
        });
      }
    }

    // 2. POST /api/hitpay-webhook — Verify HMAC-SHA256 signature & confirm paid order
    if (request.method === 'POST' && url.pathname === '/api/hitpay-webhook') {
      const rawBody = await request.text();
      const sig = request.headers.get('Hitpay-Signature') || request.headers.get('hitpay-signature') || '';
      const valid = await verifyHitPayHmac(rawBody, sig, env.HITPAY_WEBHOOK_SALT);
      if (!valid) {
        return new Response('Invalid HMAC signature', { status: 401 });
      }

      const payload = JSON.parse(rawBody);
      if (payload.status === 'completed') {
        // Order payload.reference_number is verified paid!
        // Next step when live: update Firestore orders/{reference_number} & order_tracking/{reference_number}
        // to status = "Confirmed" / "Paid" using a Firebase Service Account JWT or REST API call.
        console.log('Verified HitPay payment completed:', payload.reference_number, payload.amount, payload.currency);
      }

      return new Response(JSON.stringify({ received: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    return new Response('3DKaki Sarawak HitPay Worker Ready', { status: 200 });
  },
};
