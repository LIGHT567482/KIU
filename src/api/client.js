/* Talks to the KIU student API.

   The default base is the same-origin "/api" prefix, which the Vite dev server
   and vercel.json both rewrite to the upstream. That is deliberate: the API
   only sends CORS headers for localhost/127.0.0.1, so a browser on a Vercel URL
   calling it directly is blocked. Going through the proxy means no cross-origin
   request is ever made. Override with VITE_API_BASE_URL — see .env.example. */

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';

export const LOGIN_URL = `${API_BASE}/auth/v1/login`;
export const HOSTELS_URL = `${API_BASE}/hostels/v1/list`;

/* The service nests failures as { error: { code, message } } rather than the
   flat { message } shape you'd expect, so read both before falling back. */
function readError(body, status) {
  const message =
    body?.error?.message ||
    body?.message ||
    (status === 401 ? 'The provided credentials are incorrect.' : '');

  return {
    code: body?.error?.code || (status === 401 ? 'invalid_credentials' : 'unknown'),
    message: message || `Request failed (HTTP ${status}).`,
  };
}

export class ApiError extends Error {
  constructor(message, { code, status, retryAfter } = {}) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
    this.retryAfter = retryAfter;
  }
}

/* This API redirects to an HTML page rather than answering when it dislikes a
   request. Left alone fetch would follow that, fail CORS on the target, and
   reject — surfacing a server response as "check your connection".
   `redirect: 'manual'` makes the redirect inspectable instead
   (type 'opaqueredirect', status 0). */
function isRedirect(response) {
  return (
    response.type === 'opaqueredirect' ||
    (response.status >= 300 && response.status < 400)
  );
}

const RATE_LIMIT_MESSAGE =
  'Too many sign-in attempts. Please wait about a minute and try again.';

/* Sign-in is capped at 5 attempts/minute. Over the cap the service doesn't send
   a 429 — it throws a 500 ({"message":"An unexpected error occurred."}) with no
   rate-limit headers on it, which is indistinguishable from a genuine outage.
   The attempt that spends the last one does say X-RateLimit-Remaining: 0, so
   remember that and use it to explain the 500 that follows. */
const RATE_WINDOW_MS = 60_000;
let quotaSpentAt = 0;

function noteQuota(response) {
  if (response.headers.get('X-RateLimit-Remaining') === '0') {
    quotaSpentAt = Date.now();
  }
}

const withinRateWindow = () => Date.now() - quotaSpentAt < RATE_WINDOW_MS;

/**
 * POSTs credentials to the login endpoint.
 * Resolves with the parsed `data` payload (which carries `token`).
 */
export async function login({ registrationNo, password, signal }) {
  let response;

  try {
    response = await fetch(LOGIN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ registration_no: registrationNo, password }),
      redirect: 'manual',
      signal,
    });
  } catch (cause) {
    if (cause?.name === 'AbortError') throw cause;
    throw new ApiError(
      "Couldn't reach the portal. Check your connection and try again.",
      { code: 'network_error' },
    );
  }

  if (isRedirect(response)) {
    throw new ApiError(RATE_LIMIT_MESSAGE, {
      code: 'rate_limited',
      status: response.status,
    });
  }

  noteQuota(response);

  /* A 5xx right after the quota ran out is the rate limiter, not an outage. */
  if (response.status >= 500 && withinRateWindow()) {
    throw new ApiError(RATE_LIMIT_MESSAGE, {
      code: 'rate_limited',
      status: response.status,
    });
  }

  // A gateway error page won't be JSON, so don't assume it parses.
  const body = await response.json().catch(() => null);

  /* Kept in case the service is fixed to answer with a real 429 — it costs
     nothing, and then Retry-After gives the student an exact wait. */
  if (response.status === 429) {
    const retryAfter = Number(response.headers.get('Retry-After')) || null;
    throw new ApiError(
      retryAfter
        ? `Too many sign-in attempts. Try again in ${retryAfter} seconds.`
        : RATE_LIMIT_MESSAGE,
      { code: 'rate_limited', status: 429, retryAfter },
    );
  }

  if (!response.ok) {
    const { code, message } = readError(body, response.status);
    throw new ApiError(message, { code, status: response.status });
  }

  const data = body?.data ?? body;
  if (!data?.token) {
    throw new ApiError('Signed in, but no session token was returned.', {
      code: 'missing_token',
      status: response.status,
    });
  }

  return data;
}

/**
 * Fetches the hostel catalogue for the signed-in student.
 *
 * The backend hasn't shipped this route yet — it currently 404s — so a missing
 * endpoint is reported as `code: 'unavailable'`, distinct from an expired
 * session (401). The catalogue falls back to sample listings on the former and
 * signs the student out on the latter.
 */
export async function getHostels({ token, signal } = {}) {
  let response;

  try {
    response = await fetch(HOSTELS_URL, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      redirect: 'manual',
      signal,
    });
  } catch (cause) {
    if (cause?.name === 'AbortError') throw cause;
    throw new ApiError("Couldn't reach the hostel catalogue.", {
      code: 'unavailable',
    });
  }

  if (response.status === 404) {
    throw new ApiError('The hostel catalogue endpoint is not available yet.', {
      code: 'unavailable',
      status: 404,
    });
  }

  /* A followed redirect parses to null and would look like an empty but
     successful catalogue, so treat any redirect as unavailable. */
  if (isRedirect(response)) {
    throw new ApiError('The hostel catalogue is not available right now.', {
      code: 'unavailable',
      status: response.status,
    });
  }

  const body = await response.json().catch(() => null);

  if (response.status === 401) {
    throw new ApiError('Your session has expired. Please sign in again.', {
      code: 'unauthenticated',
      status: 401,
    });
  }

  if (!response.ok) {
    const { message } = readError(body, response.status);
    throw new ApiError(message, { code: 'unavailable', status: response.status });
  }

  /* A 200 that isn't a list of hostels — an HTML gateway page, say — should
     fall back to sample data rather than render an empty catalogue. */
  const data = body?.data ?? body;
  const list = Array.isArray(data) ? data : data?.hostels;
  if (!Array.isArray(list)) {
    throw new ApiError('The hostel catalogue returned an unexpected response.', {
      code: 'unavailable',
      status: response.status,
    });
  }

  return list;
}
