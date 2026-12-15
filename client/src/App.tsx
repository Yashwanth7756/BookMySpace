import React from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';
import { UserRole } from './types';
import LandingPage from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { PrivacyPage, TermsPage, NotFoundPage } from './pages/LegalAndNotFound';
import { TestComponentsPage } from './pages/TestComponentsPage';
import { AppShell } from './components/AppShell';
import { DashboardPage } from './pages/DashboardPage';
import { VenuesPage } from './pages/VenuesPage';
import { CreateBookingPage } from './pages/CreateBookingPage';
import { MyBookingsPage } from './pages/MyBookingsPage';
import { BookingDetailPage } from './pages/BookingDetailPage';
import { ApprovalsPage } from './pages/ApprovalsPage';
import { AdminUsersPage } from './pages/AdminUsersPage';
import { NotificationsPage } from './pages/NotificationsPage';

function ProtectedRoute({
  children,
  roles,
}: {
  children: React.ReactNode;
  roles?: UserRole[];
}) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <div className="min-h-screen bg-paper" />;
  if (!user) {
    return <Navigate to={`/login?redirect=${encodeURIComponent(location.pathname + location.search)}`} replace />;
  }
  if (roles && !roles.includes(user.role)) return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <AuthProvider>
      <NotificationProvider>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/test-components" element={<TestComponentsPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/terms" element={<TermsPage />} />

          <Route
            element={
              <ProtectedRoute>
                <AppShell />
              </ProtectedRoute>
            }
          >
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/venues" element={<VenuesPage />} />
            <Route
              path="/bookings/new"
              element={
                <ProtectedRoute roles={['ORGANIZER']}>
                  <CreateBookingPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/bookings/mine"
              element={
                <ProtectedRoute roles={['ORGANIZER']}>
                  <MyBookingsPage />
                </ProtectedRoute>
              }
            />
            <Route path="/bookings/:id" element={<BookingDetailPage />} />
            <Route
              path="/approvals"
              element={
                <ProtectedRoute roles={['HOD', 'PRINCIPAL', 'VENUE_INCHARGE']}>
                  <ApprovalsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/users"
              element={
                <ProtectedRoute roles={['ADMIN']}>
                  <AdminUsersPage />
                </ProtectedRoute>
              }
            />
            <Route path="/notifications" element={<NotificationsPage />} />
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </NotificationProvider>
    </AuthProvider>
  );
}
