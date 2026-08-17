# KIU Student Portal — React app

A basic React implementation of the KIU Student Portal sign-in and dashboard
screens, built to match the approved mockups:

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
```

## Signing in

Auth runs against the live student auth service:

```
POST https://devopshub.kiu.ac.ug/erpv2-demo/students/api/auth/v1/login
{ "registration_no": "...", "password": "..." }
```

Override the base URL with `VITE_API_BASE` in `.env.local` to point at another
environment. The endpoint sends CORS headers for `http://localhost:5173`
(`Access-Control-Allow-Origin`, preflight `204`), so no dev proxy is needed.

On success the `data.token` is saved under the `token` key, plus a display
profile under `kiu.student`. "Keep me signed in" chooses the store: ticked →
`localStorage` (survives a restart), unticked → `sessionStorage` (dies with the
tab). "Sign out" clears both from both stores.

### Temporary dev mock — remove before real data testing

The demo backend currently rejects our test account, so
[`src/mockAuth.js`](src/mockAuth.js) lets the UI be built and demoed without it.
Entering **`2025-08-41177` / `Joshua@2025`** signs you in with a fake token and
sends no request. **Any other credentials still go to the live API**, so this
never hides how the real service behaves — including a wrong password on that
same registration number, which is passed through to the backend.

It is dev-only. Every literal sits inside an `import.meta.env.DEV` branch, so a
production build drops them entirely — verify with:

```bash
npm run build && grep -rF "Joshua@2025" dist/    # must find nothing
```

Turn it off while keeping the file: `VITE_MOCK_AUTH=off` in `.env.local`.

**To remove it permanently** — one deletion and two imports:

1. delete `src/mockAuth.js`
2. remove the `mockLogin` import and the `if (mock)` block in `src/api.js`
3. remove the `MOCK_*` import and the `.dev-mock` block in `src/pages/Login.jsx`
   (and its styles in `Login.css`)

Every touchpoint is tagged with a `TEMPORARY` comment, so
`grep -rn TEMPORARY src/` lists them all.

Two things worth knowing about the endpoint:

- **Failures nest their message** as `{ "error": { "code", "message" } }`, *not*
  the flat `{ "message" }` you might expect. `src/api.js` reads both, so the real
  server text ("The provided credentials are incorrect.") reaches the student
  instead of a generic fallback.
- **It is rate limited to 5 attempts** (`X-RateLimit-Limit: 5`). A `429` is
  handled separately and surfaces the `Retry-After` delay when one is sent.

## Structure

```
src/
  main.jsx              app entry
  App.jsx               route table
  api.js                login request, error parsing, ApiError
  auth.jsx              AuthProvider, useAuth, RequireAuth route guard
  data/hostels.js       catalogue listings
  styles/tokens.css     KIU design tokens ported from the shared mockup.css
  components/
    TopBar.jsx/.css     authenticated top bar (nav, scope switcher, sign out)
  pages/
    Login.jsx/.css      SP-01
    Dashboard.jsx/.css  SP-02
    Hostels.jsx/.css    SP-H03, with working filters and sort
    ComingSoon.jsx/.css placeholder for routes not built yet
```

## Routes

| Route | Screen |
| --- | --- |
| `/` | SP-01, built |
| `/login` | SP-01, alias of `/` (the guard's redirect target) |
| `/dashboard` | SP-02, built |
| `/hostels` | SP-H03, built |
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
**hostel booking**") and the cursor is placed in the password field. After a
successful sign-in they're taken straight to the page they originally asked for,
not dumped on the dashboard. Visiting `/login` directly shows no such prompt.

The placeholder routes exist so that no link in the app is dead. Each renders the
real top bar and names the mockup it's waiting on, so navigating the app end to
end works the same way clicking through the HTML prototype does.

## Notes for the next iteration

- **Page CSS is scoped by a root class** (`.login-page`, `.dashboard-page`).
  Vite bundles all imported CSS into one global stylesheet, so the mockups' bare
  class names (`.right`, `.left`, `.field`) collide across pages — an unscoped
  `.right` from the login card was breaking the top bar's `.right` container.
  Keep new page styles scoped the same way, or move to CSS Modules.
- Dashboard module cards and the activity feed are driven by the `MODULES` and
  `ACTIVITY` arrays in `Dashboard.jsx`; the catalogue reads `data/hostels.js`.
  Swap these for API data when the backend lands.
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
