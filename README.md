# Christmas Card for Rhiannon — Backend & Deployment Guide

This Next.js (App Router) application wraps the handmade digital Christmas card UI (`code.html`) with a production-ready backend using **Supabase (PostgreSQL + Auth + RLS)**, **Resend** (Gmail notifications), and **WhatsApp Business Cloud API / Twilio WhatsApp**, ready for **Vercel** deployment.

---

## 1. Architecture Summary

- **Public Christmas Card (`/`)**:
  - Preserves the exact design, illustrations, animations, and interactions from `code.html`.
  - Server-side unlock validation in `Asia/Kolkata` (`2026-12-25T00:00:00+05:30`) via `GET /api/unlock-status` and initial server render.
  - Three-wish atomic submission via `POST /api/wishes` -> PostgreSQL RPC `submit_christmas_wishes(...)`.
- **Private Santa Dashboard (`/santa-dashboard` & `/santa-dashboard/login`)**:
  - Not linked anywhere in public navigation.
  - Protected by Supabase Auth + server-side `OWNER_EMAIL` verification + Supabase RLS (`is_santa_owner()`).
  - Displays all submissions with IST timestamps, all 3 wishes per submission, unread/read toggles, filters (`All` / `Unread` / `Read`), and email/WhatsApp delivery logs.

---

## 2. Supabase Setup

1. Create a new Supabase project at [supabase.com](https://supabase.com).
2. Open the **SQL Editor** in your Supabase dashboard and run the migration file:
   - `supabase/migrations/20261205000001_initial_schema.sql`
3. Register your owner email in `public.santa_owners` (replace with your actual Gmail):
   ```sql
   INSERT INTO public.santa_owners (email)
   VALUES ('your-personal-email@gmail.com')
   ON CONFLICT (email) DO NOTHING;
   ```
4. Create your owner account in **Supabase Dashboard → Authentication → Users → Add user** with the exact same email and a strong password.
5. (Recommended) In **Authentication → Providers → Email**, disable public signups if you want to prevent anyone else from registering.

---

## 3. Environment Variables

Copy `.env.example` to `.env.local` for local development, and add the same variables in **Vercel → Project Settings → Environment Variables**:

| Variable | Required | Description |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Your Supabase Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Your Supabase `anon` public key |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | Server-only Supabase `service_role` key (never expose to browser) |
| `NEXT_PUBLIC_APP_URL` | Yes | Deployed app URL (e.g. `https://your-card.vercel.app`) |
| `OWNER_EMAIL` | Yes | Owner's personal Gmail (must match Supabase Auth user & `santa_owners`) |
| `RESEND_API_KEY` | Yes | Resend API key for transactional email |
| `RESEND_FROM_EMAIL` | Optional | Verified sender address (defaults to `Santa Wish Desk <onboarding@resend.dev>`) |
| `WHATSAPP_PROVIDER` | Yes | `meta` (WhatsApp Business Cloud API) or `twilio` |
| `OWNER_WHATSAPP_NUMBER` | Yes | Owner's WhatsApp number in E.164 format (e.g. `+919876543210`) |
| `WHATSAPP_ACCESS_TOKEN` | If `meta` | Meta Cloud API permanent/system user access token |
| `WHATSAPP_PHONE_NUMBER_ID` | If `meta` | Meta WhatsApp Phone Number ID |
| `WHATSAPP_TEMPLATE_NAME` | Recommended if `meta` | Approved Meta template name (e.g. `santa_wish_alert`) |
| `WHATSAPP_TEMPLATE_LANG` | If `meta` | Template language code (default `en`) |
| `TWILIO_ACCOUNT_SID` | If `twilio` | Twilio Account SID |
| `TWILIO_AUTH_TOKEN` | If `twilio` | Twilio Auth Token |
| `TWILIO_WHATSAPP_FROM` | If `twilio` | Twilio WhatsApp sender (e.g. `whatsapp:+14155238886`) |

---

## 4. Email (Resend) & WhatsApp Setup

### Resend (Gmail Notifications)
1. Create an account at [resend.com](https://resend.com) and generate an API key (`RESEND_API_KEY`).
2. For testing without a custom domain, you can send from `onboarding@resend.dev` to your own Resend account email (`OWNER_EMAIL`). For production, verify your domain in Resend and set `RESEND_FROM_EMAIL`.

### WhatsApp (Meta Cloud API or Twilio)
- **Option A — Meta WhatsApp Business Cloud API (`WHATSAPP_PROVIDER=meta`)**:
  - Set up a Meta App with WhatsApp product in Meta for Developers.
  - Create and get approval for a utility/notification message template (e.g. `santa_wish_alert`) with the alert text, and set `WHATSAPP_TEMPLATE_NAME`.
- **Option B — Twilio WhatsApp (`WHATSAPP_PROVIDER=twilio`)**:
  - Enable the Twilio WhatsApp Sandbox (or approved WhatsApp sender), opt-in your `OWNER_WHATSAPP_NUMBER`, and set `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, and `TWILIO_WHATSAPP_FROM`.

> Note: If email or WhatsApp delivery fails, wishes remain safely stored in Supabase and the error is logged in `notification_logs` and shown in `/santa-dashboard`.

---

## 5. Local Development & Vercel Deployment

```bash
npm install
npm run dev
```

To deploy to **Vercel**:
1. Push this repository to GitHub/GitLab/Bitbucket (ensure `.env.local` is never committed).
2. Import the project in Vercel, configure all environment variables from `.env.example`, and deploy.
3. Update `NEXT_PUBLIC_APP_URL` to your production Vercel URL.
