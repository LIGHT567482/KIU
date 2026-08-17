import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth';
// TEMPORARY: dev-only notice. Remove this import with src/mockAuth.js.
import { MOCK_CREDENTIALS, MOCK_ENABLED } from '../mockAuth';
import './Login.css';

/* Friendly names for the guarded routes, so a bounced visitor is told which
   screen they were reaching for rather than just "you must sign in". */
const PATH_LABELS = {
  '/dashboard': 'your dashboard',
  '/hostels': 'hostel booking',
  '/hostels/my-bookings': 'your hostel bookings',
  '/registration': 'course registration',
  '/results': 'your results',
  '/finance': 'your finance page',
  '/profile': 'your profile',
  '/help': 'help & support',
  '/notifications': 'your notifications',
};

const QUICK_LINKS = [
  { icon: '🏠', title: 'Hostel booking', note: 'Open for 2026/2027 Sem 1' },
  { icon: '📚', title: 'Course registration', note: 'Opens 2 May' },
  { icon: '💳', title: 'Pay tuition', note: 'MoMo, card, bank wire' },
  { icon: '📊', title: 'My results', note: 'Semester 2 released' },
];

export default function Login() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [registrationNo, setRegistrationNo] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const regRef = useRef(null);

  const redirectedFrom = location.state?.from?.pathname;
  const from = redirectedFrom || '/dashboard';

  /* Bounced here by the route guard: put the cursor straight in the form so the
     student can act on the prompt without hunting for it. */
  useEffect(() => {
    if (redirectedFrom) regRef.current?.focus();
  }, [redirectedFrom]);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    if (!registrationNo.trim()) {
      setError('Enter your registration number.');
      return;
    }
    if (!password) {
      setError('Enter your portal password.');
      return;
    }

    setBusy(true);
    try {
      await signIn({ registrationNo, password, remember });
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login-page">
      <main className="login-main">
        <div className="header-row">
          <div className="lockup">
            <div className="crest">
              <img src="/kiu-logo.jpg" alt="Kampala International University" />
            </div>
            <div className="name">
              Kampala International University
              <small>Student Portal · Exploring the Heights</small>
            </div>
          </div>
          <div className="top-link">
            New student? <a href="#apply">Apply for admission →</a>
          </div>
        </div>

        <div className="composition">
          {/* ---- LEFT: editorial ---- */}
          <section className="left">
            <div className="eyebrow">Welcome back</div>
            <h1>
              Every part of<br />your KIU life,<br />
              <span className="accent">in one sign-in.</span>
            </h1>
            <p className="lede">
              Register for courses. Book your hostel for next semester. See your results.
              Pay your fees. Chat with your department. All in one place, from any device,
              anywhere in the world.
            </p>

            <div className="quick-links">
              {QUICK_LINKS.map((link) => (
                <div className="ql" key={link.title}>
                  <div className="ic">{link.icon}</div>
                  <div>
                    <b>{link.title}</b>
                    <small>{link.note}</small>
                  </div>
                </div>
              ))}
            </div>

            <div className="whats-new">
              <span className="tag">📣 Notice</span>
              <p>
                <b>Returning students:</b> hostel booking window is now open. International
                and sponsored students are encouraged to book early to secure preferred blocks.
              </p>
              <a href="#notice">Read notice →</a>
            </div>
          </section>

          {/* ---- RIGHT: sign-in card ---- */}
          <section className="right">
            <div className="headline">Sign in · Returning students</div>
            <h2>
              Let&apos;s get you <em>home.</em>
            </h2>
            <p className="sub">
              New to KIU? <a href="#apply">Apply for admission</a> instead — that&apos;s a
              different portal for first-time applicants.
            </p>

            {redirectedFrom && (
              <div className="auth-notice" role="status">
                <span className="ic">🔒</span>
                <p>
                  Please sign in first to continue to{' '}
                  <b>{PATH_LABELS[redirectedFrom] || 'that page'}</b>. We&apos;ll take you
                  straight there once you&apos;re in.
                </p>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate>
              <div className="field">
                <label htmlFor="registration_no">
                  Registration number <a href="#help">What&apos;s this?</a>
                </label>
                <div className="ctl">
                  <span className="icn">👤</span>
                  <input
                    id="registration_no"
                    name="registration_no"
                    ref={regRef}
                    type="text"
                    autoComplete="username"
                    autoFocus
                    placeholder="e.g. 2024/BSE/001/PS"
                    value={registrationNo}
                    onChange={(e) => setRegistrationNo(e.target.value)}
                  />
                </div>
              </div>

              <div className="field">
                <label htmlFor="password">
                  Password <a href="#forgot">Forgot?</a>
                </label>
                <div className="ctl">
                  <span className="icn">🔒</span>
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Your portal password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    className="toggle"
                    onClick={() => setShowPassword((v) => !v)}
                  >
                    {showPassword ? 'HIDE' : 'SHOW'}
                  </button>
                </div>
              </div>

              <label className="remember">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                />
                Keep me signed in on this device (30 days)
              </label>

              {error && (
                <p className="form-error" role="alert">
                  {error}
                </p>
              )}

              <button type="submit" className="cta" disabled={busy}>
                {busy ? 'Signing you in…' : 'Sign in to my portal'} <span>→</span>
              </button>
            </form>

            {/* TEMPORARY: dev-only notice. Remove with src/mockAuth.js. */}
            {MOCK_ENABLED && MOCK_CREDENTIALS && (
              <div className="dev-mock" data-testid="dev-mock">
                <b>Dev mock auth is on.</b> Use{' '}
                <code>{MOCK_CREDENTIALS.registrationNo}</code> /{' '}
                <code>{MOCK_CREDENTIALS.password}</code> to sign in without the
                backend. Any other credentials go to the live API.
              </div>
            )}

            <div className="alt-auth">
              <div className="k">Or continue with</div>
              <div className="grid">
                <a href="#sso">🎓 Campus SSO</a>
                <a href="#google">📱 Google Workspace</a>
              </div>
            </div>

            <div className="foot-r">
              <div>
                <a href="#status">System status</a> · <a href="#privacy">Privacy</a> ·{' '}
                <a href="#help">Help</a>
              </div>
              <div>v4.1.2</div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
