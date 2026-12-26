import { Icon } from '../ui/Icon';
import { Logo } from '../ui/Logo';
import './Layout.css';

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-col">
            <Logo size={24} />
            <p className="footer-copy">
              Movies, live football watch parties, and special big-screen screenings across Addis Ababa.
            </p>
          </div>

          <div className="footer-col">
            <h3 className="footer-heading">Cinema Halls</h3>
            <p className="footer-item">
              <Icon name="location_on" size={16} style={{ color: 'var(--color-primary)' }} />
              Bole &amp; Kazanchis, Addis Ababa, Ethiopia
            </p>
            <p className="footer-item">
              <Icon name="schedule" size={16} style={{ color: 'var(--color-primary)' }} />
              Open daily · 11:00 AM – 11:30 PM EAT
            </p>
          </div>

          <div className="footer-col">
            <h3 className="footer-heading">Support</h3>
            <a href="mailto:support@reelora.et" className="footer-item footer-link">
              <Icon name="mail" size={16} style={{ color: 'var(--color-primary)' }} />
              support@reelora.et
            </a>
            <a href="tel:+251115550194" className="footer-item footer-link">
              <Icon name="call" size={16} style={{ color: 'var(--color-primary)' }} />
              +251 11 555 0194
            </a>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© 2026 REELORA Cinema &amp; Live Screenings</span>
          <span>Need help at the door? Show your ticket code to any hall usher.</span>
        </div>
      </div>
    </footer>
  );
}
