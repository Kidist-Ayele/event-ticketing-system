import { Link } from 'react-router-dom';
import { Logo } from '../ui/Logo';
import './Layout.css';

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <Logo size={24} />
        <span>Addis Ababa, Ethiopia · Movies, Live Football &amp; Special Screenings</span>
        <div style={{ display: 'flex', gap: '1.25rem' }}>
          <Link to="/events">Discover</Link>
          <Link to="/login">Sign In</Link>
          <Link to="/register">Register</Link>
        </div>
      </div>
    </footer>
  );
}
