<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/7dcc30d1-1742-4b74-81c7-6c5584c1ec35

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Optional: set `VITE_API_BASE_URL` in `.env.local` (see [.env.example](.env.example)).
   Defaults to the local Django API at `http://127.0.0.1:8000/api`.
3. Run the app:
   `npm run dev`

## Deploy to Vercel

See [VERCEL_DEPLOY.md](VERCEL_DEPLOY.md). Build settings are in
[vercel.json](vercel.json); set the Root Directory to `frontend` and the
`VITE_API_BASE_URL` environment variable to the deployed API URL.
