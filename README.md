# KIU Student Portal — React app

A React implementation of the KIU Student Portal. Signing in goes **straight to
the hostel catalogue** — the dashboard is intentionally bypassed.

Built to match the approved mockups:

- **SP-01 Sign in** — `https://devopshub.kiu.ac.ug/mockups/student-portal/01-login.html`
- **SP-02 Dashboard** — `https://devopshub.kiu.ac.ug/mockups/student-portal/02-dashboard.html`
- **SP-H03 Hostel catalogue** — `https://devopshub.kiu.ac.ug/mockups/student-portal/hostels/03-catalogue.html`

The mockups are a clickable prototype, so navigation is part of the spec: every
nav item and CTA in them goes somewhere, and it does here too.

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production bundle in dist/
npm run preview  # serve that bundle locally, proxy included
```

## The API proxy — read this before deploying

The student API **only sends CORS headers for `localhost` and `127.0.0.1`.**
Every other origin — a `*.vercel.app` URL, or the dev server reached over a LAN
IP — gets no `Access-Control-Allow-Origin` and the browser blocks the response.
A deployed build calling the API directly would compile fine and then fail on
every single login.

So the app never calls the API cross-origin. It talks to a same-origin `/api`
prefix, rewritten to the upstream on the server side, where CORS doesn't apply:

| Environment | Rewrites `/api/*` | Configured in |
| --- | --- | --- |
| `npm run dev` / `npm run preview` | Vite proxy | `vite.config.js` |
| Vercel | Vercel rewrite | `vercel.json` |

Both point at `https://devopshub.kiu.ac.ug/erpv2-demo/students/api`. **Keep the
two in step** — if you change one, change the other.

In `vercel.json` the `/api/:path*` rule must stay **before** the SPA catch-all,
or the catch-all swallows it and the API returns `index.html`.

## Deploying to Vercel

Import the repo; the Vite preset needs no changes (`npm run build` → `dist`).
`vercel.json` supplies both rewrites — the API proxy and the SPA fallback that
stops a refresh on `/hostels` returning a 404.

No environment variables are required.

To confirm a deployment is wired correctly, this must return the backend's JSON
error rather than HTML:

```bash
curl -s -X POST https://<your-deployment>/api/auth/v1/login \
  -H 'Content-Type: application/json' -H 'Accept: application/json' \
  --data '{"registration_no":"x","password":"y"}'
# {"error":{"code":"invalid_credentials","message":"The provided credentials are incorrect."}}
```

## Signing in

Auth runs against the live student auth service:

```
POST /api/auth/v1/login          → …/erpv2-demo/students/api/auth/v1/login
{ "registration_no": "...", "password": "..." }
```

`VITE_API_BASE_URL` overrides the base; it defaults to `/api`. Point it at the
absolute upstream only to debug locally — that works from `localhost` but
**will fail in production**, for the CORS reason above. See `.env.example`.

On success the `data.token` is saved under the `token` key, plus a display
profile under `kiu.student`. "Keep me signed in" chooses the store: ticked →
`localStorage` (survives a restart), unticked → `sessionStorage` (dies with the
tab). "Sign out" clears both from both stores.

### Credentials

There is no mock, bypass, or demo account. Every sign-in is a real request to
the service above, in development and production alike. Student credentials are
typed into the form and are never stored in the repo, in an env file, or in the
bundle — the only thing persisted is the token the server returns.

### Quirks of this endpoint

- **Failures nest their message** as `{ "error": { "code", "message" } }`, *not*
  the flat `{ "message" }` you might expect. `readError()` reads both, so the
  real server text ("The provided credentials are incorrect.") reaches the
  student instead of a generic fallback.
- **Rate limited to 5 sign-ins per minute per IP** (`X-RateLimit-Limit: 5`),
  and it does **not** answer with a `429` when you exceed that. It returns a
  `500` (`{"message":"An unexpected error occurred."}`) carrying no rate-limit
  headers — indistinguishable from a real outage. The attempt that spends the
  last of the quota does report `X-RateLimit-Remaining: 0`, so `client.js`
  remembers that and uses it to explain the `500` that follows, rather than
  showing "Sign-in failed (HTTP 500)". A genuine `429` is still handled if the
  service is ever fixed.
- **It redirects instead of answering** when a request arrives without
  `Accept: application/json` — over the rate limit it sends a `302` to an HTML
  page that has no CORS headers. Followed, that surfaces as a bogus "check your
  connection" error, so both requests use `redirect: 'manual'` and treat a
  redirect as an error rather than following it.
- **Rate limiting is pooled in production.** Proxied requests all leave from
  Vercel's egress IPs, so the 5/min limit is shared across everyone using the
  deployment. Fine for a demo; needs a backend allowlist before real traffic.

## Structure

```
vercel.json             API proxy + SPA fallback rewrites
vite.config.js          the same API proxy, for dev and preview
.env.example            documented environment variables
src/
  main.jsx              app entry
  App.jsx               route table
  api/client.js         login + hostels requests, error parsing, ApiError
  context/AuthContext.jsx  AuthProvider, useAuth, RequireAuth route guard
  data/hostels.js       fallback catalogue listings
  styles/tokens.css     KIU design tokens ported from the shared mockup.css
  components/
    TopBar.jsx/.css     authenticated top bar (nav, scope switcher, sign out)
  pages/
    Login.jsx/.css      SP-01
    Dashboard.jsx/.css  SP-02 — built, but no longer in the flow
    Hostels.jsx/.css    SP-H03, with working filters and sort
    ComingSoon.jsx/.css placeholder for routes not built yet
```

## Routes

| Route | Screen |
| --- | --- |
| `/` | SP-01, built |
| `/login` | SP-01, alias of `/` (the guard's redirect target) |
| `/hostels` | SP-H03, built — **where signing in lands** |
| `/dashboard` | SP-02, built but unlinked (see below) |
| `/hostels/my-bookings` | placeholder (SP-H10) |
| `/registration` | placeholder (SP-06) |
| `/results` | placeholder (SP-07) |
| `/finance` | placeholder (SP-08) |
| `/profile` | placeholder (SP-03) |
| `/help` | placeholder (SP-05) |
| `/notifications` | placeholder (SP-04) |

Everything except `/login` sits behind `RequireAuth`. A signed-out visitor who
hits any of them is redirected to `/login`, where the sign-in card shows a prompt
naming the screen they were reaching for ("Please sign in first to continue to
**hostel booking**"). After a successful sign-in they're taken straight to the
page they originally asked for. Visiting `/login` directly shows no such prompt,
and signing in there lands on `/hostels`. Any unknown path also resolves to
`/hostels`.

**The dashboard is deliberately bypassed.** `SP-02` is still built and still
routed, but nothing links to it — not the top bar, not the catalogue breadcrumb,
and not the post-login redirect. Restoring it means adding it back to
`NAV_ITEMS` in `TopBar.jsx` and changing `from` in `Login.jsx`.

The placeholder routes exist so that no link in the app is dead. Each renders the
real top bar and names the mockup it's waiting on, so navigating the app end to
end works the same way clicking through the HTML prototype does.

## Notes for the next iteration

- **Page CSS is scoped by a root class** (`.login-page`, `.dashboard-page`).
  Vite bundles all imported CSS into one global stylesheet, so the mockups' bare
  class names (`.right`, `.left`, `.field`) collide across pages — an unscoped
  `.right` from the login card was breaking the top bar's `.right` container.
  Keep new page styles scoped the same way, or move to CSS Modules.
- **The hostel catalogue API does not exist yet.** Every candidate path returns
  `{"message":"The requested page was not found."}`, so `getHostels()` currently
  always fails and the catalogue falls back to `data/hostels.js`, showing a
  "Showing sample listings" notice. This is wired API-first: when the backend
  ships the route, only `HOSTELS_URL` in `api/client.js` and the field mapping
  in `toHostel()` should need revisiting, and the page flips to live data on its
  own. `toHostel()` accepts several plausible field spellings, so it may already
  fit.
- Dashboard module cards and the activity feed are driven by the `MODULES` and
  `ACTIVITY` arrays in `Dashboard.jsx`. Swap these for API data too when the
  backend lands.
- Each dashboard module card is clickable across its whole surface — the CTA is
  stretched over the card with an `::after` overlay rather than the card being
  wrapped in a second anchor, so each card still contains exactly one link and
  stays keyboard-navigable.
- **Catalogue filter defaults deviate from the mockup.** SP-H03 ships with
  "Double" and "WiFi" pre-ticked but still renders all six listings — being
  static, its controls and its results disagree. The app starts unconstrained so
  the full inventory shows on load; ticking the boxes then narrows it for real.
- **"Reserve →" on a hostel card does nothing yet.** It's a dead anchor in the
  mockup too, and there's no booking-flow mockup to build against
  (`hostels/04-detail.html` is a 404). Needs a design before it can be wired.
