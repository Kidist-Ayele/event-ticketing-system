import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../ui/Icon';
import { Logo } from '../ui/Logo';
import './Layout.css';

interface SubPageHeaderProps {
  backTo: string;
  backLabel: string;
  rightSlot?: ReactNode;
}

export function SubPageHeader({ backTo, backLabel, rightSlot }: SubPageHeaderProps) {
  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to={backTo} className="nav-link" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', paddingLeft: '0.5rem' }}>
          <Icon name="arrow_back" size={18} />
          <span className="back-label">{backLabel}</span>
        </Link>

        <Link to="/" aria-label="REELORA home">
          <Logo size={26} />
        </Link>

        <div className="navbar-actions">{rightSlot ?? <span style={{ width: 64 }} />}</div>
      </div>
    </header>
  );
}
