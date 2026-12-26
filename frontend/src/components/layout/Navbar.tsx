import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../features/auth/AuthContext';
import { Icon } from '../ui/Icon';
import { Logo } from '../ui/Logo';
import './Layout.css';

interface NavbarProps {
  overlay?: boolean;
}

const HOME_SECTIONS = ['hero', 'about', 'experiences'] as const;
type HomeSection = (typeof HOME_SECTIONS)[number];

export function Navbar({ overlay = false }: NavbarProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<HomeSection>('hero');
  const isHome = location.pathname === '/';

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!overlay) return;
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [overlay]);

  // Track which landing section is currently in view to move the amber underline.
  useEffect(() => {
    if (!isHome) return;
    const onScroll = () => {
      const marker = window.scrollY + window.innerHeight * 0.35;
      let current: HomeSection = 'hero';
      for (const id of HOME_SECTIONS) {
        const el = document.getElementById(id);
        if (el && el.offsetTop <= marker) {
          current = id;
        }
      }
      setActiveSection(current);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [isHome]);

  const scrollToSection = (sectionId: HomeSection) => {
    setMobileOpen(false);
    if (!isHome) {
      navigate(sectionId === 'hero' ? '/' : `/#${sectionId}`);
      return;
    }
    setActiveSection(sectionId);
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
          {isHome ? (
            <>
              <button
                type="button"
                className={`nav-link ${activeSection === 'hero' ? 'active' : ''}`}
                onClick={() => scrollToSection('hero')}
              >
                Discover
              </button>
              <button
                type="button"
                className={`nav-link ${activeSection === 'about' ? 'active' : ''}`}
                onClick={() => scrollToSection('about')}
              >
                About
              </button>
              <button
                type="button"
                className={`nav-link ${activeSection === 'experiences' ? 'active' : ''}`}
                onClick={() => scrollToSection('experiences')}
              >
                Our Event
              </button>
            </>
          ) : (
            <>
              <NavLink to="/events" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                Discover
              </NavLink>
              <button type="button" className="nav-link" onClick={() => scrollToSection('about')}>
                About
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
            </>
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
          <button
            type="button"
            className="nav-menu-btn"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
          >
            <Icon name={mobileOpen ? 'close' : 'menu'} size={20} />
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav className="mobile-drawer" aria-label="Mobile navigation">
          {isHome ? (
            <>
              <button type="button" className={`mobile-nav-link ${activeSection === 'hero' ? 'active' : ''}`} onClick={() => scrollToSection('hero')}>
                Discover
              </button>
              <button type="button" className={`mobile-nav-link ${activeSection === 'about' ? 'active' : ''}`} onClick={() => scrollToSection('about')}>
                About
              </button>
              <button type="button" className={`mobile-nav-link ${activeSection === 'experiences' ? 'active' : ''}`} onClick={() => scrollToSection('experiences')}>
                Our Event
              </button>
            </>
          ) : (
            <>
              <NavLink to="/events" className={({ isActive }) => `mobile-nav-link ${isActive ? 'active' : ''}`}>
                Discover
              </NavLink>
              <button type="button" className="mobile-nav-link" onClick={() => scrollToSection('about')}>
                About
              </button>
              {user?.role === 'organizer' ? (
                <NavLink to="/organizer" className={({ isActive }) => `mobile-nav-link ${isActive ? 'active' : ''}`}>
                  Studio
                </NavLink>
              ) : user?.role === 'staff' ? (
                <NavLink to="/staff" className={({ isActive }) => `mobile-nav-link ${isActive ? 'active' : ''}`}>
                  Door Staff
                </NavLink>
              ) : (
                <NavLink to="/my-tickets" className={({ isActive }) => `mobile-nav-link ${isActive ? 'active' : ''}`}>
                  My Tickets
                </NavLink>
              )}
            </>
          )}
        </nav>
      )}
    </header>
  );
}
