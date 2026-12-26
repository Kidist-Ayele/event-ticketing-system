import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../features/auth/AuthContext';
import { Badge } from '../ui/Badge';
import { Icon } from '../ui/Icon';
import { useToast } from '../ui/Toast';
import './HeaderMenus.css';

export function UserMenu() {
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener('mousedown', onOutside);
    return () => window.removeEventListener('mousedown', onOutside);
  }, [open]);

  if (!user) return null;

  const initial = user.name.trim().charAt(0).toUpperCase() || 'U';
  const firstName = user.name.trim().split(/\s+/)[0] || user.name;
  const roleLink =
    user.role === 'organizer'
      ? { to: '/organizer', label: 'Organizer Studio', icon: 'dashboard' }
      : user.role === 'staff'
        ? { to: '/staff', label: 'Door Staff Hub', icon: 'qr_code_scanner' }
        : { to: '/my-tickets', label: 'My Tickets', icon: 'confirmation_number' };

  const handleLogout = () => {
    setOpen(false);
    logout();
    navigate('/');
  };

  return (
    <div ref={wrapRef} className="header-menu-wrap">
      <button
        type="button"
        className="avatar-trigger"
        aria-label={`Account menu for ${user.name}`}
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
      >
        <span className="avatar-circle">{initial}</span>
        <span className="avatar-first-name">{firstName}</span>
      </button>

      {open && (
        <div className="header-popover" role="menu">
          <div className="user-popover-head">
            <div style={{ fontWeight: 700, fontSize: '0.94rem' }}>{user.name}</div>
            <div style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)', marginBottom: '0.45rem' }}>
              {user.email}
            </div>
            <Badge tone="amber">{user.role}</Badge>
          </div>

          <Link to={roleLink.to} className="popover-action" role="menuitem" onClick={() => setOpen(false)}>
            <Icon name={roleLink.icon} size={18} />
            {roleLink.label}
          </Link>

          <button
            type="button"
            className="popover-action"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              showToast('Profile settings will be added in a future update.', 'info');
            }}
          >
            <Icon name="settings" size={18} />
            Profile Settings
          </button>

          <div className="popover-divider" />

          <button type="button" className="popover-action is-danger" role="menuitem" onClick={handleLogout}>
            <Icon name="logout" size={18} />
            Sign Out
          </button>
        </div>
      )}
    </div>
  );
}
