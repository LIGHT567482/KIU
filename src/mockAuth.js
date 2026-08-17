/* ---------------------------------------------------------------------------
 * TEMPORARY DEVELOPMENT SCAFFOLDING — REMOVE BEFORE REAL DATA TESTING
 * ---------------------------------------------------------------------------
 * The erpv2-demo backend rejects our test account, so this lets the UI be built
 * and demoed without it. It short-circuits `login()` in src/api.js when — and
 * only when — the credentials below are entered exactly.
 *
 * Any other credentials still go to the real backend, so this never hides how
 * the live service behaves.
 *
 * To remove it (one deletion, one import):
 *   1. delete this file
 *   2. delete the `mockLogin` import + the `if (mock)` block in src/api.js
 *
 * It is inert in production: `import.meta.env.DEV` is statically false in a
 * build, so Vite tree-shakes this away entirely. Verify with:
 *   npm run build && grep -r "Joshua@2025" dist/   # must find nothing
 * ------------------------------------------------------------------------- */

/** Dev-only, and can be switched off with VITE_MOCK_AUTH=off in .env.local. */
export const MOCK_ENABLED =
  import.meta.env.DEV && import.meta.env.VITE_MOCK_AUTH !== 'off';

/* Every literal below sits inside an `import.meta.env.DEV ? … : null` branch.
   Vite replaces DEV with `false` at build time, so the minifier drops the whole
   branch and the credentials never appear in dist/ — not merely unreachable,
   but absent. Assigning them at module scope instead WOULD leak them, because
   Rollup keeps exported object literals that another module imports. */

/** The only credential pair the mock will accept. Null outside dev. */
export const MOCK_CREDENTIALS = import.meta.env.DEV
  ? { registrationNo: '2025-08-41177', password: 'Joshua@2025' }
  : null;

/* Shaped to mirror the real service's success payload, so swapping back to the
   live backend exercises the exact same parsing path in toProfile(). */
const MOCK_PAYLOAD = import.meta.env.DEV
  ? {
      token: 'mock.dev.token.NOT-A-REAL-SESSION',
      student: {
        registration_no: '2025-08-41177',
        name: 'Joshua Semucyo',
        first_name: 'Joshua',
        year_of_study: 3,
        programme: 'BSc Software Engineering',
        campus: 'Kampala Main Campus',
        term: '2026/2027 · Sem 1',
      },
    }
  : null;

/**
 * Returns a fake success payload when the dev credentials match, else null so
 * the caller falls through to the real endpoint.
 */
export async function mockLogin({ registrationNo, password }) {
  if (!MOCK_ENABLED || !MOCK_CREDENTIALS) return null;
  if (
    registrationNo.trim() !== MOCK_CREDENTIALS.registrationNo ||
    password !== MOCK_CREDENTIALS.password
  ) {
    return null;
  }

  // Mimic a network round-trip so loading states are exercised realistically.
  await new Promise((resolve) => setTimeout(resolve, 500));

  console.warn(
    '[mock auth] Signed in with DEVELOPMENT credentials — no request was sent ' +
      'to the backend. Remove src/mockAuth.js before real data testing.',
  );

  return structuredClone(MOCK_PAYLOAD);
}
