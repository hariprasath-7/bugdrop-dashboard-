# bugdrop-dashboard

Multi-tenant Next.js web console for [BugDrop](https://github.com/hariprasath-7/bugdrop) — live at **[bugdrop-dashboard.vercel.app](https://bugdrop-dashboard.vercel.app)**.

Manage connected private GitHub repositories, allowed origins, privacy flags, multi-framework install snippets, AI setup prompts, test issues, and report logs — with zero env editing or backend redeploys.

## Live Links

| Resource | URL |
| --- | --- |
| **Live Dashboard** | https://bugdrop-dashboard.vercel.app |
| **Live Backend (`bugdrop-server`)** | https://bugdrop-server.vercel.app/health |
| **SDK Monorepo** | https://github.com/hariprasath-7/bugdrop |
| **Dashboard Repo** | https://github.com/hariprasath-7/bugdrop-dashboard- |
| **Server Repo** | https://github.com/hariprasath-7/bugdrop-server |
| **npm Packages** | [`@bugdrop-js/react`](https://www.npmjs.com/package/@bugdrop-js/react) · [`@bugdrop-js/vanilla`](https://www.npmjs.com/package/@bugdrop-js/vanilla) · [`@bugdrop-js/core`](https://www.npmjs.com/package/@bugdrop-js/core) |

## Features

- **3-step public landing page + safe interactive demo** (dogfoods `@bugdrop-js/react` with simulated submission — zero spam in GitHub).
- **GitHub App OAuth sign-in** with AES-256-GCM encrypted `HttpOnly` session cookies, automatic GitHub token refresh, and per-user tenant isolation.
- **Auto-filled `allowedOrigins`** extracted from each GitHub repo's `homepage` URL, plus 1-click `localhost:3000`, `localhost:5173`, and `localhost:8080` chips.
- **Multi-framework install snippets** (`React / Next.js`, `HTML / Script`, `Vanilla JS`) with dynamic `position` & `theme`.
- **Copy AI Setup Prompt** button tailored to the active snippet tab (including `excludePaths="/login,/auth/*"`).
- **Send Test Issue** button (`POST /api/projects/[projectKey]/test`) to verify repo integration in one click.
- **Free-tier protection**: 5 projects per user by default (configurable via `BUGDROP_MAX_PROJECTS_PER_USER`; bypassed for `BUGDROP_SUPERADMIN_LOGIN`).

## Prerequisites (Self-Hosting)

1. A running [`bugdrop-server`](https://github.com/hariprasath-7/bugdrop-server) with `DATABASE_URL` / `POSTGRES_URL` and `ADMIN_API_KEY` configured.
2. Enable OAuth Redirect URI on your GitHub App (**BugDrop1**):
   - Go to **Settings → Developer settings → GitHub Apps → BugDrop1 → Edit → Identifying and authorizing users**.
   - Add **Redirect URI**:
     - Production: `https://bugdrop-dashboard.vercel.app/api/auth/callback`
     - Local dev: `http://localhost:3001/api/auth/callback`
   - Copy **Client ID** and generate a **Client secret** (under **Credentials** in the left sidebar).

## Environment Variables

Copy `.env.example` → `.env.local` (or add the same keys in Vercel):

- `NEXT_PUBLIC_DASHBOARD_URL` — dashboard base URL (no trailing slash)
- `BUGDROP_SERVER_URL` / `NEXT_PUBLIC_BUGDROP_SERVER_URL` — live `bugdrop-server` URL
- `BUGDROP_ADMIN_API_KEY` — must match `ADMIN_API_KEY` on `bugdrop-server`
- `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` — from your GitHub App
- `NEXT_PUBLIC_GITHUB_APP_SLUG` — slug of your GitHub App (e.g. `bugdrop1`)
- `SESSION_SECRET` — random 32+ char string used to derive the AES-256-GCM session cookie encryption key (`node -e "console.log(crypto.randomUUID()+crypto.randomUUID())"`)
- `BUGDROP_SUPERADMIN_LOGIN` — optional GitHub login allowed to view/manage legacy unowned seeded projects
- `BUGDROP_MAX_PROJECTS_PER_USER` — optional per-user free-tier limit (defaults to `5`)

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3001`.

## Deploy to Vercel

1. Push this repo to GitHub (`https://github.com/hariprasath-7/bugdrop-dashboard-`).
2. Import it on [vercel.com/new](https://vercel.com/new) (auto-detects **Next.js**).
3. Add the environment variables above.
4. Confirm your production **Redirect URI** (`https://bugdrop-dashboard.vercel.app/api/auth/callback`) inside your GitHub App settings.

## License

MIT © Hariprasath
