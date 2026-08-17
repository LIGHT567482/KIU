/* Talks to the KIU student auth service.
   Override the base with VITE_API_BASE in .env.local when pointing at staging. */

// TEMPORARY: dev-only credential bypass. Delete this import with src/mockAuth.js.
import { mockLogin } from './mockAuth';

const API_BASE =
  import.meta.env.VITE_API_BASE ||
  'https://devopshub.kiu.ac.ug/erpv2-demo/students/api';

export const LOGIN_URL = `${API_BASE}/auth/v1/login`;

/* The service nests failures as { error: { code, message } } rather than the
   flat { message } shape you'd expect, so read both before falling back. */
function readError(body, status) {
  const message =
    body?.error?.message ||
    body?.message ||
    (status === 401 ? 'The provided credentials are incorrect.' : '');

  return {
    code: body?.error?.code || (status === 401 ? 'invalid_credentials' : 'unknown'),
    message: message || `Sign-in failed (HTTP ${status}).`,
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

/**
 * POSTs credentials to the login endpoint.
 * Resolves with the parsed `data` payload (which carries `token`).
 */
export async function login({ registrationNo, password, signal }) {
  // TEMPORARY: dev-only bypass — see src/mockAuth.js for how to remove.
  const mock = await mockLogin({ registrationNo, password });
  if (mock) return mock;

  let response;

  try {
    response = await fetch(LOGIN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ registration_no: registrationNo, password }),
      signal,
    });
  } catch (cause) {
    if (cause?.name === 'AbortError') throw cause;
    throw new ApiError(
      "Couldn't reach the portal. Check your connection and try again.",
      { code: 'network_error' },
    );
  }

  // A gateway error page won't be JSON, so don't assume it parses.
  const body = await response.json().catch(() => null);

  if (response.status === 429) {
    const retryAfter = Number(response.headers.get('Retry-After')) || null;
    throw new ApiError(
      retryAfter
        ? `Too many sign-in attempts. Try again in ${retryAfter} seconds.`
        : 'Too many sign-in attempts. Please wait a moment and try again.',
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
