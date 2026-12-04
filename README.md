# Sign My Shirt

A virtual sign-out shirt for final-year students. Owners create a shirt, open it for a 24-hour signing window, and share a link or QR code. Friends and family open the link, enter their name (and an optional message), draw or type a signature, and drag it onto the front or back of the shirt. They don't need an account.

## Features

- **Owner accounts** (email + password via Supabase Auth), one shirt per account
- **Shirt customisation:** colour, name / department / school on the breast pocket, "Class of 'YY" on the front or back
- **Signing link + QR code**, active for exactly 24 hours after the owner opens it (one time only)
- **Signers:** no login; draw or type a signature, pick a marker colour, then drag, resize and tilt it on the shirt
- **One signature per device**, plus per-network rate limits and a honeypot field against bots
- **Owner views:** the shirt mockup (front/back, zoom) and a full list of signers with their messages
- **Gift details:** optional bank details that signers see only after signing, with a copy button
- **Download** the finished shirt (both sides) as a PNG
- **Email notifications** to the owner when someone signs (any SMTP provider)
- **Link previews** (Open Graph images) for WhatsApp and other apps
- **Support the app** page (Buy Me a Coffee link and/or bank details from env vars)

## Stack

Next.js 15 (App Router) · TypeScript · Tailwind CSS v4 · Supabase (Postgres, Auth) · Vercel

## How data is protected

- Row Level Security on every table. Owners can read only their own shirt, signatures and bank details.
- Signer names and messages are never returned publicly. The public shirt endpoint returns only signature artwork and positions.
- Signing goes through `/api/sign`, which calls a database function guarded by a server-only secret (`SMS_SERVER_SECRET`). Device ids and IPs are stored only as salted hashes.
- The 24-hour window and "one signature per device" rule are enforced in the database.

## Environment variables

See `.env.example`.

| Variable | Required | Notes |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | yes | |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | yes | |
| `SMS_SERVER_SECRET` | yes | `select value from app_private.config where key = 'server_secret'` |
| `NEXT_PUBLIC_SITE_URL` | no | Defaults to the Vercel production URL |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | no | Enables email notifications |
| `NEXT_PUBLIC_SUPPORT_BMC_URL` | no | Buy Me a Coffee link |
| `NEXT_PUBLIC_SUPPORT_BANK_NAME`, `..._ACCOUNT_NUMBER`, `..._ACCOUNT_NAME` | no | Bank details on the Support page |

## Supabase settings to check

- **Authentication → URL Configuration:** set *Site URL* to your Vercel URL and add `https://<your-domain>/auth/confirm` to the redirect URLs.
- **Authentication → Providers → Email:** Supabase's built-in email sender only delivers to your own team's addresses. Either turn off **Confirm email** or add custom SMTP (the same SMTP details used for notifications work).

## Local development

```bash
npm install
cp .env.example .env.local   # fill in the values
npm run dev
```
