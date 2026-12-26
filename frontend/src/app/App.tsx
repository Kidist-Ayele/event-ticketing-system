import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { MobileBottomNav } from '../components/layout/MobileBottomNav';
import { CurtainStage } from '../components/motion/CurtainStage';
import { ProtectedRoute } from '../components/ui/ProtectedRoute';
import { ToastProvider } from '../components/ui/Toast';
import { AuthProvider } from '../features/auth/AuthContext';
import { LoginPage } from '../features/auth/LoginPage';
import { RegisterPage } from '../features/auth/RegisterPage';
import { DiscoverPage } from '../features/events/DiscoverPage';
import { EventDetailPage } from '../features/events/EventDetailPage';
import { LandingPage } from '../features/landing/LandingPage';
import { ManageScreeningPage } from '../features/organizer/ManageScreeningPage';
import { OrganizerDashboardPage } from '../features/organizer/OrganizerDashboardPage';
import { ScreeningFormPage } from '../features/organizer/ScreeningFormPage';
import { GateScannerPage } from '../features/scanner/GateScannerPage';
import { StaffScreeningsPage } from '../features/scanner/StaffScreeningsPage';
import { MyTicketsPage } from '../features/tickets/MyTicketsPage';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route
              element={
                <CurtainStage>
                  <Outlet />
                </CurtainStage>
              }
            >
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
            </Route>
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

            <Route
              path="/organizer"
              element={
                <ProtectedRoute roles={['organizer']}>
                  <OrganizerDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/organizer/events/new"
              element={
                <ProtectedRoute roles={['organizer']}>
                  <ScreeningFormPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/organizer/events/:id"
              element={
                <ProtectedRoute roles={['organizer']}>
                  <ManageScreeningPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/organizer/events/:id/edit"
              element={
                <ProtectedRoute roles={['organizer']}>
                  <ScreeningFormPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/staff"
              element={
                <ProtectedRoute roles={['staff']}>
                  <StaffScreeningsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/staff/events/:id/scan"
              element={
                <ProtectedRoute roles={['staff']}>
                  <GateScannerPage />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          <MobileBottomNav />
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
