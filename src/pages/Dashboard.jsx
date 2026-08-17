import { Link } from 'react-router-dom';
import TopBar from '../components/TopBar';
import { useAuth } from '../context/AuthContext';
import './Dashboard.css';

const MODULES = [
  {
    badge: 'Available now',
    title: '🏠 Hostel booking',
    body: "Your registration is valid. Browse and book for 2026/2027 Sem 1. Returning students' window closes 20 May.",
    action: 'Browse hostels →',
    to: '/hostels',
    outline: false,
  },
  {
    badge: '1 booking',
    title: '📋 My bookings',
    body: 'You have one active booking for 2025/2026 Sem 2. Check-out is scheduled 22 May.',
    action: 'View bookings',
    to: '/hostels/my-bookings',
    outline: true,
  },
  {
    badge: 'Open',
    title: '📚 Course registration',
    body: 'Register for your Year 3 Sem 1 courses. 18 credits selected, awaiting final confirmation.',
    action: 'Continue registration →',
    to: '/registration',
    outline: false,
  },
  {
    badge: 'UGX 160k due',
    title: '💳 Finance',
    body: 'Pay tuition, view receipts, and review your balances. Hostel balance is due 10 May.',
    action: 'View finance →',
    to: '/finance',
    outline: false,
  },
  {
    badge: 'GPA 3.82',
    title: '📊 Results',
    body: 'View semester transcripts and grade summaries. Sem 2 results released last week.',
    action: 'View results →',
    to: '/results',
    outline: true,
  },
  {
    badge: 'Open',
    title: '📞 Help & support',
    body: 'Contact the hostel office, submit a complaint, or check our FAQ.',
    action: 'Get help',
    to: '/help',
    outline: true,
  },
];

const ACTIVITY = [
  {
    tone: '',
    title: 'Hostel booking window opens',
    detail: 'Returning students can now book for 2026/2027 Sem 1. You have 31 days remaining.',
    time: '2 hours ago',
  },
  {
    tone: 'info',
    title: 'Registration validated for 2026/2027 Sem 1',
    detail: "You're eligible for returning-student services including hostel booking.",
    time: 'Yesterday',
  },
  {
    tone: 'warn',
    title: 'Balance reminder: UGX 160,000 due for current hostel',
    detail: 'Pay before 10 May to avoid late fees.',
    link: { label: 'Pay now', to: '/finance' },
    time: '3 days ago',
  },
];

export default function Dashboard() {
  const { student } = useAuth();

  return (
    <div className="dashboard-page">
      <TopBar />

      <div className="app no-side">
        <div className="crumbs">Dashboard</div>

        <div className="kiu-hero with-pill">
          <div>
            {/* The login response carries neither year nor programme, so each
                part is dropped when absent rather than rendering a stray "Year"
                or a dangling separator. */}
            <div className="eyebrow">
              {student.year ? `Welcome back, Year ${student.year}` : 'Welcome back'}
            </div>
            <h1>Hello, {student.firstName}.</h1>
            <p className="sub">
              {[student.programme, student.campus]
                .filter(Boolean)
                .map((part) => `${part} · `)
                .join('')}
              Registration for 2026/2027 Sem 1 is open until 15 May.
            </p>
          </div>
          <div className="pill">
            <div className="k">Current registration</div>
            <b>✓ Valid · 2026/2027 Sem 1</b>
          </div>
        </div>

        <div className="module-grid">
          {MODULES.map((mod) => (
            <div className="module" key={mod.title}>
              <span className="badge">{mod.badge}</span>
              <h3>{mod.title}</h3>
              <p>{mod.body}</p>
              <Link className={`kiu-cta${mod.outline ? ' outline' : ''}`} to={mod.to}>
                {mod.action}
              </Link>
            </div>
          ))}
        </div>

        <div className="activity">
          <h3>Recent activity</h3>
          {ACTIVITY.map((item) => (
            <div className="row" key={item.title}>
              <span className={`dot ${item.tone}`.trim()} />
              <div>
                <b>{item.title}</b>
                <div className="detail">
                  {item.detail}{' '}
                  {item.link && (
                    <Link className="inline-link" to={item.link.to}>
                      {item.link.label}
                    </Link>
                  )}
                </div>
              </div>
              <span className="time">{item.time}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
