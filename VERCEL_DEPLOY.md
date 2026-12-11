# Deploy the frontend to Vercel

The frontend is a Vite + React SPA in this `frontend/` folder. All Vercel
build settings live in [`vercel.json`](./vercel.json) (framework preset,
`npm run build`, output `dist/`, SPA fallback rewrite), so the dashboard
needs only two things: the **Root Directory** and one **environment variable**.

## Option A — Vercel dashboard (recommended)

1. Push this repository to GitHub/GitLab/Bitbucket if it isn't pushed yet.
2. In [vercel.com](https://vercel.com) → **Add New → Project** → import the repo.
3. Under **Root Directory**, select `frontend`. Framework should auto-detect
   as **Vite** from `vercel.json`; leave build/output settings as-is.
4. Under **Environment Variables**, add (Production + Preview):
   - `VITE_API_BASE_URL` = `https://back-tourism.onrender.com/api`
     (replace with your actual Render service URL if it differs)
5. Click **Deploy**. Vite env vars are baked in at build time, so after
   changing `VITE_API_BASE_URL` you must redeploy for it to take effect.

## Option B — Vercel CLI

```powershell
cd frontend
npm install -g vercel
vercel link                                          # one-time: link this folder to a project
vercel env add VITE_API_BASE_URL production          # paste the Render /api URL when prompted
vercel env add VITE_API_BASE_URL preview             # optional, for preview deployments
vercel --prod                                        # production deploy
```

## After deploying — allow the new origin on the backend

The Django API sits behind CORS (`CORS_ALLOW_ALL_ORIGINS = False`), so the
browser blocks API calls from any origin that is not allowlisted.
The production frontend origin `https://front-tourism-lake.vercel.app` is
already in the backend's default `CORS_ALLOWED_ORIGINS` /
`CSRF_TRUSTED_ORIGINS` in `settings.py` (and in both `render.yaml`
blueprints), so no dashboard change is needed for it. If you add a custom
domain or use `APP_URL` on Render, add that origin too:

- `APP_URL` = `https://front-tourism-lake.vercel.app` (no trailing slash)
  — `settings.py` automatically adds `APP_URL` to both `CORS_ALLOWED_ORIGINS`
  and `CSRF_TRUSTED_ORIGINS`.
- Optionally `CORS_ALLOWED_ORIGINS` / `CSRF_TRUSTED_ORIGINS` with the same
  origin (plus your custom domain) if you use more than one frontend origin.

Redeploy/restart the Render service after changing these, then load the
Vercel URL and confirm the marketplace data and login work (watch the
browser console for CORS errors if not).

## Notes

- Routing is state-based (`activePage` in `src/App.jsx`), so the SPA rewrite
  in `vercel.json` is future-proofing for any path-based URLs — static files
  under `assets/` are still served directly.
- Node version is pinned via [`.nvmrc`](./.nvmrc) (22) for the Vercel build.
- The backend must be deployed separately — see `../server/RENDER_DEPLOY.md`.
