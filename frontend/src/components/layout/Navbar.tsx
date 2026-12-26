import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../features/auth/AuthContext';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { Logo } from '../ui/Logo';
import './Layout.css';

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" aria-label="REELORA home">
          <Logo />
        </Link>

        <nav className="navbar-links" aria-label="Main navigation">
          <NavLink to="/events" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            Discover
          </NavLink>
          {user?.role === 'attendee' && (
            <NavLink to="/my-tickets" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              My Tickets
            </NavLink>
          )}
          {user?.role === 'organizer' && (
            <NavLink to="/organizer" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              Organizer Studio
            </NavLink>
          )}
          {user?.role === 'staff' && (
            <NavLink to="/staff" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              Door Staff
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
              <Button variant="outline" size="sm" onClick={handleLogout}>
                Sign Out
              </Button>
            </>
          ) : (
            <Link to="/login">
              <Button size="sm">Sign In</Button>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
