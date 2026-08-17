import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { login as loginRequest } from '../api/client';

const TOKEN_KEY = 'token';
const PROFILE_KEY = 'kiu.student';

const AuthContext = createContext(null);

/* The confirmed shape of a successful sign-in:

     data.student_user = { uuid, registration_no, name, email,
                           is_active, campus_id }
     data.token
     data.device_status

   Note what is NOT there: programme, year of study, and term. Those were
   previously defaulted to mockup values, which meant every student was shown
   "Year 3 · BSc Software Engineering" regardless of who they were. Anything the
   service doesn't send now renders empty instead — no display is better than a
   confidently wrong one. */

/* campus_id is a slug ("western"), not something to show a student. Map the ones
   we've seen and title-case anything new rather than inventing a campus. */
const CAMPUS_NAMES = {
  western: 'Western Campus',
  main: 'Kampala Main Campus',
  kampala: 'Kampala Main Campus',
};

function campusFrom(student) {
  if (student.campus) return student.campus;
  const id = student.campus_id;
  if (!id) return '';
  return CAMPUS_NAMES[id] || String(id).replace(/\b\w/g, (c) => c.toUpperCase());
}

function initialsFrom(name, fallback) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return String(fallback || 'ST').replace(/[^A-Za-z0-9]/g, '').slice(0, 2).toUpperCase();
}

/* `student_user` is what the service actually sends; the other spellings are
   kept as cheap insurance in case a different environment differs. */
export function toProfile(data, registrationNo) {
  const s = data?.student_user ?? data?.student ?? data?.user ?? data ?? {};
  const fullName = s.name || s.full_name || s.student_name || '';
  const firstName =
    s.first_name || s.firstname || (fullName ? fullName.split(/\s+/)[0] : '') || 'there';

  return {
    registrationNo: s.registration_no || registrationNo,
    id: s.uuid || s.registration_no || registrationNo,
    email: s.email || '',
    firstName,
    fullName: fullName || firstName,
    initials: initialsFrom(fullName || firstName, registrationNo),
    campus: campusFrom(s),
    // Not returned by the login endpoint — left empty rather than fabricated.
    year: s.year_of_study || s.year || null,
    programme: s.programme || s.program || s.course || '',
    term: s.term || s.semester || '',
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
