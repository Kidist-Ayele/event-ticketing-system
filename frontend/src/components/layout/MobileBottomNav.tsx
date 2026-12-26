import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../../features/auth/AuthContext';
import { Icon } from '../ui/Icon';
import './MobileBottomNav.css';

interface DockLink {
  to: string;
  icon: string;
  label: string;
  end?: boolean;
}

/**
 * Floating mobile-only bottom pill dock with glowing active amber circle.
 * Hidden on desktop, landing hero, and login/register curtain routes.
 */
export function MobileBottomNav() {
  const { user } = useAuth();
  const { pathname } = useLocation();

  if (!user || pathname === '/' || pathname === '/login' || pathname === '/register') {
    return null;
  }

  const links: DockLink[] =
    user.role === 'organizer'
      ? [
          { to: '/organizer', icon: 'dashboard', label: 'Studio', end: true },
          { to: '/organizer/events/new', icon: 'add_circle', label: 'New Screening' },
          { to: '/events', icon: 'movie', label: 'Discover' },
        ]
      : user.role === 'staff'
        ? [
            { to: '/staff', icon: 'qr_code_scanner', label: 'Gates' },
            { to: '/events', icon: 'movie', label: 'Discover' },
          ]
        : [
            { to: '/events', icon: 'movie', label: 'Discover' },
            { to: '/my-tickets', icon: 'confirmation_number', label: 'My Tickets' },
          ];

  return (
    <div className="mobile-dock-wrap">
      <nav className="mobile-dock" aria-label="Mobile quick navigation">
        {links.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            aria-label={item.label}
            title={item.label}
            className={({ isActive }) => `dock-item ${isActive ? 'active' : ''}`}
          >
            <Icon name={item.icon} size={23} />
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
