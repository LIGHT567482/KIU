import { Link } from 'react-router-dom';
import TopBar from '../components/TopBar';
import './ComingSoon.css';

/* Real route for a screen that has a mockup but no React implementation yet.
   Keeps navigation intact instead of leaving dead links in the top bar. */
export default function ComingSoon({ title, mockup, blurb }) {
  return (
    <div className="coming-page">
      <TopBar />

      <div className="app no-side">
        <div className="crumbs">
          <Link to="/dashboard">Dashboard</Link>
          <span className="sep">›</span> {title}
        </div>

        <div className="panel">
          <div className="ic">🚧</div>
          <h1>{title}</h1>
          <p>{blurb}</p>
          {mockup && (
            <p className="mockup">
              Designed in mockup <b>{mockup}</b> — not yet built in React.
            </p>
          )}
          <Link className="kiu-cta" to="/dashboard">
            ← Back to dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
