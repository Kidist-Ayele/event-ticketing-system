import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../features/auth/AuthContext';
import { Icon } from '../ui/Icon';
import { Logo } from '../ui/Logo';
import './Layout.css';

interface NavbarProps {
  overlay?: boolean;
}

export function Navbar({ overlay = false }: NavbarProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const isHome = location.pathname === '/';

  useEffect(() => {
    if (!overlay) return;
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [overlay]);

  const scrollToSection = (sectionId: string) => {
    if (!isHome) {
      navigate(`/#${sectionId}`);
      return;
    }
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const classes = ['navbar', overlay ? 'navbar-overlay' : '', scrolled ? 'is-scrolled' : '']
    .filter(Boolean)
    .join(' ');

  return (
    <header className={classes}>
      <div className="container navbar-inner">
        <Link to="/" aria-label="REELORA home">
          <Logo />
        </Link>

        <nav className="navbar-links" aria-label="Main navigation">
          <NavLink to="/events" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            Discover
          </NavLink>
          <button type="button" className="nav-link" onClick={() => scrollToSection('about')}>
            About
          </button>
          <button type="button" className="nav-link" onClick={() => scrollToSection('experiences')}>
            Our Events
          </button>
          {user?.role === 'organizer' ? (
            <NavLink to="/organizer" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              Studio
            </NavLink>
          ) : user?.role === 'staff' ? (
            <NavLink to="/staff" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              Door Staff
            </NavLink>
          ) : (
            <NavLink to="/my-tickets" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              My Tickets
            </NavLink>
          )}
        </nav>

        <div className="navbar-actions">
          {user ? (
            <>
              <span className="nav-role-pill">
                <Icon name="account_circle" size={18} style={{ color: 'var(--color-primary)' }} />
                {user.name}
              </span>
              <button type="button" className="nav-signin-pill" onClick={handleLogout}>
                Sign Out
              </button>
            </>
          ) : (
            <Link to="/login" className="nav-signin-pill">
              <Icon name="person" size={17} />
              Sign In
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
