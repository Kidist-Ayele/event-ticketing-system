import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Navbar } from '../components/layout/Navbar';
import { EmptyState } from '../components/ui/ProgressAndEmpty';
import { ProtectedRoute } from '../components/ui/ProtectedRoute';
import { ToastProvider } from '../components/ui/Toast';
import { AuthProvider } from '../features/auth/AuthContext';
import { LoginPage } from '../features/auth/LoginPage';
import { RegisterPage } from '../features/auth/RegisterPage';
import { DiscoverPage } from '../features/events/DiscoverPage';
import { EventDetailPage } from '../features/events/EventDetailPage';
import { LandingPage } from '../features/landing/LandingPage';
import { MyTicketsPage } from '../features/tickets/MyTicketsPage';

function ComingSoon({ title }: { title: string }) {
  return (
    <>
      <Navbar />
      <div className="container" style={{ padding: '4rem 1.5rem', maxWidth: 560 }}>
        <EmptyState icon="movie" title={title} description="Coming up in the next step." />
      </div>
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/events" element={<DiscoverPage />} />
            <Route path="/events/:id" element={<EventDetailPage />} />
            <Route
              path="/my-tickets"
              element={
                <ProtectedRoute roles={['attendee']}>
                  <MyTicketsPage />
                </ProtectedRoute>
              }
            />
            <Route path="/organizer" element={<ComingSoon title="Organizer Studio" />} />
            <Route path="/staff" element={<ComingSoon title="Door Staff Hub" />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
