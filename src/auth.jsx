import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { login as loginRequest } from './api';

const TOKEN_KEY = 'token';
const PROFILE_KEY = 'kiu.student';

const AuthContext = createContext(null);

/* Display fallbacks for the chrome (greeting, avatar, scope switcher). The login
   response is the source of truth wherever it actually carries these fields. */
const PROFILE_DEFAULTS = {
  year: 3,
  programme: 'BSc Software Engineering',
  campus: 'Kampala Main Campus',
  term: '2026/2027 · Sem 1',
};

function initialsFrom(name, fallback) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return String(fallback || 'ST').replace(/[^A-Za-z0-9]/g, '').slice(0, 2).toUpperCase();
}

/* The exact success payload isn't pinned down yet, so pick up whichever of the
   common field spellings the service sends and degrade gracefully otherwise. */
export function toProfile(data, registrationNo) {
  const s = data?.student ?? data?.user ?? data ?? {};
  const fullName = s.name || s.full_name || s.student_name || '';
  const firstName =
    s.first_name || s.firstname || (fullName ? fullName.split(/\s+/)[0] : '') || 'there';

  return {
    ...PROFILE_DEFAULTS,
    registrationNo: s.registration_no || registrationNo,
    id: s.registration_no || registrationNo,
    firstName,
    fullName: fullName || firstName,
    initials: initialsFrom(fullName || firstName, registrationNo),
    year: s.year_of_study || s.year || PROFILE_DEFAULTS.year,
    programme: s.programme || s.program || s.course || PROFILE_DEFAULTS.programme,
    campus: s.campus || PROFILE_DEFAULTS.campus,
    term: s.term || s.semester || PROFILE_DEFAULTS.term,
  };
}

/* A remembered session lives in localStorage; otherwise it's session-scoped and
   dies with the tab. Read both so a reload restores whichever was used. */
function readStored(key) {
  try {
    return localStorage.getItem(key) ?? sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function readProfile() {
  try {
    const raw = readStored(PROFILE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [student, setStudent] = useState(readProfile);
  const [token, setToken] = useState(() => readStored(TOKEN_KEY));

  const signIn = useCallback(async ({ registrationNo, password, remember, signal }) => {
    const data = await loginRequest({ registrationNo, password, signal });
    const profile = toProfile(data, registrationNo.trim());
    const store = remember ? localStorage : sessionStorage;

    store.setItem(TOKEN_KEY, data.token);
    store.setItem(PROFILE_KEY, JSON.stringify(profile));

    setToken(data.token);
    setStudent(profile);
    return profile;
  }, []);

  const signOut = useCallback(() => {
    for (const store of [localStorage, sessionStorage]) {
      store.removeItem(TOKEN_KEY);
      store.removeItem(PROFILE_KEY);
    }
    setToken(null);
    setStudent(null);
  }, []);

  const value = useMemo(
    () => ({ student, token, isAuthenticated: Boolean(token), signIn, signOut }),
    [student, token, signIn, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}

/** Route guard — bounces visitors without a token back to the sign-in screen. */
export function RequireAuth({ children }) {
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) return <Navigate to="/login" state={{ from: location }} replace />;
  return children;
}
