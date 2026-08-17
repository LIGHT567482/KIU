import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './TopBar.css';

/* Mirrors the nav in the SP-02 mockup — every entry routes somewhere real.
   Dashboard is deliberately absent: the portal opens on the catalogue. */
const NAV_ITEMS = [
  { label: 'Hostels', to: '/hostels' },
  { label: 'Registration', to: '/registration' },
  { label: 'Results', to: '/results' },
  { label: 'Finance', to: '/finance' },
  { label: 'Profile', to: '/profile' },
  { label: 'Help', to: '/help' },
];

export default function TopBar() {
  const { student, signOut } = useAuth();
  const navigate = useNavigate();

  function handleSignOut() {
    signOut();
    navigate('/login', { replace: true });
  }

  return (
    <div className="topbar">
      <Link className="lockup" to="/hostels">
        <div className="crest">
          <img src="/kiu-logo.jpg" alt="KIU" />
        </div>
        <div className="word">
          Student Portal
          <small>Exploring the Heights</small>
        </div>
      </Link>

      <nav>
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) => (isActive ? 'is-active' : undefined)}
          >
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="right">
        <div className="scope-switcher">
          <div className="trigger">
            <span className="icn">🏫</span>
            <span className="label">
              <b>{student?.campus || 'KIU'}</b>
              <small>{student?.term}</small>
            </span>
            <span className="chev">▾</span>
          </div>
        </div>

        <Link className="icon" to="/notifications" aria-label="Notifications">
          🔔<span className="badge">1</span>
        </Link>
        <span className="lang">EN ▾</span>
        <Link className="avatar" to="/profile" aria-label="Profile">
          {student?.initials}
        </Link>
        <button type="button" className="signout" onClick={handleSignOut}>
          Sign out
        </button>
      </div>
    </div>
  );
}
