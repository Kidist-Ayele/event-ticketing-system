import type { ReactNode } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../features/auth/AuthContext';
import type { Role } from '../../types/api';
import { Button } from './Button';
import { EmptyState } from './ProgressAndEmpty';

interface ProtectedRouteProps {
  roles?: Role[];
  children: ReactNode;
}

export function ProtectedRoute({ roles, children }: ProtectedRouteProps) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="container" style={{ padding: '4rem 1.5rem' }}>
        <div className="skeleton" style={{ height: 32, width: 220, marginBottom: '1rem' }} />
        <div className="skeleton" style={{ height: 180, width: '100%' }} />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (roles && !roles.includes(user.role)) {
    return (
      <div className="container" style={{ padding: '4rem 1.5rem', maxWidth: 560 }}>
        <EmptyState
          icon="lock"
          title="Access Restricted"
          description="Your account role doesn't have permission to view this page. Sign in with the right role or return to screenings."
          action={
            <Link to="/events">
              <Button>Browse Screenings</Button>
            </Link>
          }
        />
      </div>
    );
  }

  return <>{children}</>;
}
