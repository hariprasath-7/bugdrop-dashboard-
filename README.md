# bugdrop-dashboard

Multi-tenant Next.js web console for [BugDrop](https://github.com/hariprasath-7/bugdrop). Manage connected private GitHub repositories, allowed origins, privacy flags, install snippets, and report logs — with zero env editing or backend redeploys.

## Prerequisites

1. A running [`bugdrop-server`](https://github.com/hariprasath-7/bugdrop-server) with `DATABASE_URL` / `POSTGRES_URL` and `ADMIN_API_KEY` configured.
2. Enable OAuth callback on your existing GitHub App (**BugDrop1**):
   - Go to **Settings → Developer settings → GitHub Apps → BugDrop1 → Edit → General**.
   - Add **Callback URL**:
     - Local dev: `http://localhost:3001/api/auth/callback`
     - Production: `https://<your-dashboard>.vercel.app/api/auth/callback`
   - Copy **Client ID** and generate a **Client secret**.

## Environment Variables

Copy `.env.example` → `.env.local` (or add the same keys in Vercel):

- `NEXT_PUBLIC_DASHBOARD_URL` — dashboard base URL (no trailing slash)
- `BUGDROP_SERVER_URL` / `NEXT_PUBLIC_BUGDROP_SERVER_URL` — live `bugdrop-server` URL
- `BUGDROP_ADMIN_API_KEY` — must match `ADMIN_API_KEY` on `bugdrop-server`
- `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` — from your GitHub App
- `NEXT_PUBLIC_GITHUB_APP_SLUG` — slug of your GitHub App (e.g. `bugdrop1`)
- `SESSION_SECRET` — random 32+ char string (`node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`)
- `BUGDROP_SUPERADMIN_LOGIN` — optional GitHub login allowed to view/manage legacy unowned seeded projects

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3001`.

## Deploy to Vercel

1. Push this repo to GitHub.
2. Import it on [vercel.com/new](https://vercel.com/new) (auto-detects **Next.js**).
3. Add the environment variables above.
4. Add your production callback URL (`https://<your-dashboard>.vercel.app/api/auth/callback`) inside your GitHub App settings.
