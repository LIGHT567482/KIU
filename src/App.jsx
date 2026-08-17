import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { AuthProvider, RequireAuth } from './context/AuthContext';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Hostels from './pages/Hostels';
import ComingSoon from './pages/ComingSoon';

/* Screens that exist as mockups but aren't built in React yet. They still get
   real routes so every link in the top bar and on the dashboard goes somewhere. */
const PENDING = [
  {
    path: '/hostels/my-bookings',
    title: 'My bookings',
    mockup: 'SP-H10',
    blurb: 'Your active hostel bookings, check-in and check-out dates, and payment status.',
  },
  {
    path: '/registration',
    title: 'Course registration',
    mockup: 'SP-06',
    blurb: 'Pick your Year 3 Semester 1 courses and confirm your credit load.',
  },
  {
    path: '/results',
    title: 'Results',
    mockup: 'SP-07',
    blurb: 'Semester transcripts, grade summaries, and your cumulative GPA.',
  },
  {
    path: '/finance',
    title: 'Finance',
    mockup: 'SP-08',
    blurb: 'Tuition and hostel balances, payment history, and downloadable receipts.',
  },
  {
    path: '/profile',
    title: 'Profile',
    mockup: 'SP-03',
    blurb: 'Your personal details, programme information, and account settings.',
  },
  {
    path: '/help',
    title: 'Help & support',
    mockup: 'SP-05',
    blurb: 'Contact the hostel office, submit a complaint, or browse the FAQ.',
  },
  {
    path: '/notifications',
    title: 'Notifications',
    mockup: 'SP-04',
    blurb: 'Announcements, deadline reminders, and updates from your department.',
  },
];

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* "/" is the sign-in entry point per the brief; /login is kept as an
              alias so the guard's redirect target and existing links both work. */}
          <Route path="/" element={<Login />} />
          <Route path="/login" element={<Login />} />

          <Route
            element={
              <RequireAuth>
                <Outlet />
              </RequireAuth>
            }
          >
            <Route path="/hostels" element={<Hostels />} />
            {/* Signing in goes straight to the catalogue, so nothing links here
                any more. The route stays so the screen isn't lost. */}
            <Route path="/dashboard" element={<Dashboard />} />
            {PENDING.map((p) => (
              <Route
                key={p.path}
                path={p.path}
                element={<ComingSoon title={p.title} mockup={p.mockup} blurb={p.blurb} />}
              />
            ))}
          </Route>

          <Route path="*" element={<Navigate to="/hostels" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
