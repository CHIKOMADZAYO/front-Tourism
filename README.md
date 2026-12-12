# PwaniEco Frontend

The React + Vite single-page frontend for **PwaniEco**, the Kenyan Coast boat
charter and licensed local tour guide marketplace. It talks to the Django
REST API (see `../server/`) for auth, experiences, bookings, M-Pesa payments,
AI dispatch/search, and provider verification.

## Stack

- React 19 + Vite 8, React Router 7 (real URLs, lazy-loaded pages)
- Bootstrap 5.3 (selective SCSS build — see `src/bootstrap.scss`) plus custom
  `.pw-*` design tokens in `src/index.css`
- Package manager: **Bun** (`bun.lock` is committed)

## Run locally

```bash
bun install
bun run dev        # http://localhost:3000
```

Optional environment (see `.env.example`): copy to `.env.local` and set
`VITE_API_BASE_URL` if your API is not at the default
`http://127.0.0.1:8000/api`.

```bash
bun run build      # production build -> dist/
bun run preview    # preview the production build
bun run lint       # tsc --noEmit
```

## Routes

| URL | Page |
| --- | --- |
| `/` | Landing |
| `/marketplace` | Marketplace home |
| `/boats`, `/boats/:boatId` | Boat discovery & details |
| `/guides`, `/guides/:guideId` | Guide discovery & profiles |
| `/booking` | Booking flow (M-Pesa + QR check-in) |
| `/auth` | Sign in / sign up |
| `/dashboard/tourist` | Tourist trips |
| `/dashboard/provider`, `/dashboard/provider/experiences`, `/dashboard/provider/onboarding` | Provider area |
| `/dashboard/admin` | Admin |
| `/about`, `/contact`, `/faqs` | Info pages |

Dashboard routes are role-guarded; unauthenticated visitors are redirected
to `/auth`. Pages call `onNavigate('<page-key>')` (e.g. `'boats'`) rather
than URLs directly — the mapping lives in `src/App.jsx` (`PAGE_PATHS`).

## Deploy

The site deploys unchanged to either platform:

- **Vercel** — settings in `vercel.json` (Root Directory: this folder).
  See [VERCEL_DEPLOY.md](VERCEL_DEPLOY.md). Set `VITE_API_BASE_URL` in the
  project environment variables.
- **Netlify** — settings in `netlify.toml` (SPA redirect + cache/security
  headers). Set `VITE_API_BASE_URL` under Site settings → Environment
  variables, then redeploy.

The production frontend origin `https://front-tourism-lake.vercel.app` is
already allowlisted in the backend's CORS/CSRF defaults
(`server/backend/pwanieco_project/settings.py`).
