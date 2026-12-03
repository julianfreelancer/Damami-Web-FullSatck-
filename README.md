# Damami Samaj — Next.js full-stack

Vite + React frontend (`public.zip`) और Express + MongoDB backend (`src.zip`) को एक ही Next.js (App Router) project में merge किया गया है।
**UI / design / Tailwind classes / translations में कोई बदलाव नहीं** — सिर्फ routing और API wiring बदली है।

## Run

```bash
npm install
cp .env.example .env.local      # (already provided if you used the zip) fill values
npm run dev                     # http://localhost:3000
npm run seed:superadmin         # creates / updates the super admin from .env.local
npm run build && npm start      # production
npm test                        # integration tests (in-memory MongoDB)
```

Frontend और API अब **same origin** पर हैं, इसलिए CORS और `VITE_API_BASE_URL` की ज़रूरत नहीं (axios base URL = `/api`).
अलग API server use करना हो तो `NEXT_PUBLIC_API_BASE_URL` set करें।

## Structure

```
src/
  app/                    Next.js routes (pages + api)
    (public)/             /information /form /payment /user/dashboard   (UserLayout)
    login/
    admin/…               guarded by AdminShell (+ per-page permission guard)
    superadmin/…          guarded by SuperAdminShell
    users/[userId]/       legacy URL kept from the old router
    api/…/route.ts        47 route handlers  (was Express routers)
  views/                  old src/pages/* (renamed: Next treats src/pages as the Pages Router)
  modules/ components/ layouts/ contexts/ i18n/ …   unchanged frontend code
  lib/router.tsx          react-router-dom API (useNavigate, NavLink, …) on top of next/navigation
  server/                 old Express backend: controllers, models, services, validators, middleware
    http/                 small adapter that runs Express-style handlers inside Next route handlers
```

## What changed (and why)

| Area | Change |
| --- | --- |
| Routing | `react-router-dom` → file-based App Router. Components still import `useNavigate/NavLink/…` but from `@/lib/router`. `<Outlet/>` → `{children}`. |
| Guards | `ProtectedRoute / RoleProtectedRoute / PermissionProtectedRoute` keep the same logic, now wrap `children`. |
| Rendering | `app/providers.tsx` mounts the tree after the browser loads, same as the old SPA (auth/language come from `localStorage`). |
| API | Every Express route is a `route.ts` using `route(...middleware, controller)`. Controllers, validators, models are untouched apart from import paths. |
| `/v1/*` | Still works (rewrite to `/api/*`). |
| Rate limit | `express-rate-limit` → small in-memory limiter (per server instance). |
| Uploads | `multer` → multipart parsed by the adapter (memory, same 5 MB limit). Cloudinary or base64 data-URI fallback, as before. |
| DB | Cached mongoose connection (works with hot reload / serverless). |
| Env | Validated lazily, so `next build` doesn't need secrets. `PORT`, `CORS_ORIGINS` no longer used. |

## Things worth knowing

* `GET /api/users/lookup` (used by the Payment page search) existed in `communityUser.routes.ts` but was never mounted in the Express app, so it was hitting `/:id`. It is now a real public route.
* `PUT /api/users/profile-image` used to save `/uploads/profiles/undefined` (memory storage has no filename). It now stores the image like `/api/upload/image` does.
* Hosts with a ~4.5 MB request limit (e.g. Vercel) will reject larger signature-image payloads.
* Set `CLIENT_URL` to your real domain in production (used in e-mail links) and keep `.env.local` out of git.
