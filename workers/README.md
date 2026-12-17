# 3DKaki Sarawak — HitPay Cloudflare Worker Setup

This folder is ignored by Firebase Hosting (`firebase.json`) and contains the ready-to-deploy **Cloudflare Worker** for when your HitPay Malaysia merchant account is approved.

## Quick Deploy Steps (Once HitPay Is Approved)

1. Install Wrangler CLI (`npm i -g wrangler`) and sign in (`wrangler login`).
2. Add your HitPay secrets (never commit keys into code):
   ```bash
   cd workers
   wrangler secret put HITPAY_API_KEY
   wrangler secret put HITPAY_WEBHOOK_SALT
   ```
3. Deploy to Cloudflare Workers:
   ```bash
   wrangler deploy
   ```
4. Copy your deployed Worker URL (e.g. `https://3dkaki-hitpay-worker.<your-subdomain>.workers.dev`) and register `https://<worker-url>/api/hitpay-webhook` in **HitPay Dashboard → Developers → Webhooks**.
5. Switch `HITPAY_ENV = "live"` in `wrangler.toml` after sandbox testing passes.
