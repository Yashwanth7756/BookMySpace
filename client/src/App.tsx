import React from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';
import { AppLayout } from './components/layout/AppLayout';
import { PageLoader } from './components/ui/Spinner';
import { UserRole } from './types';

import { LoginPage } from './pages/auth/LoginPage';
import { OrganizerDashboard } from './pages/organizer/OrganizerDashboard';
import { MyBookingsPage } from './pages/organizer/MyBookingsPage';
import { CreateBookingPage } from './pages/organizer/CreateBookingPage';
import { BookingDetailPage } from './pages/organizer/BookingDetailPage';
import { ApproverDashboard } from './pages/approver/ApproverDashboard';
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { UsersPage } from './pages/admin/UsersPage';
import { VenueListPage } from './pages/venue/VenueListPage';
import { VenueDetailPage } from './pages/venue/VenueDetailPage';
import { DayBoardPage } from './pages/venue/DayBoardPage';
import { DoorPanelPage } from './pages/venue/DoorPanelPage';
import { NotificationsPage } from './pages/notifications/NotificationsPage';
import LandingPage from './pages/public/LandingPage';

function ProtectedRoute({
  children,
  roles,
}: {
  children: React.ReactNode;
  roles?: UserRole[];
}) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <PageLoader />;
  if (!user) {
    const redirect = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?redirect=${redirect}`} replace />;
  }
  if (roles && !roles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />;
  }
  return <>{children}</>;
}

function DashboardRouter() {
  const { user } = useAuth();
  if (!user) return null;

  switch (user.role) {
    case 'ORGANIZER':
      return <OrganizerDashboard />;
    case 'HOD':
    case 'PRINCIPAL':
    case 'VENUE_INCHARGE':
      return <ApproverDashboard showMap />;
    case 'ADMIN':
      return <AdminDashboard showMap />;
    default:
      return <Navigate to="/login" replace />;
  }
}

export default function App() {
  return (
    <AuthProvider>
      <NotificationProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />

          {/* Standalone Door Panel display — no sidebar or top navbar */}
          <Route
            path="/panel/:venueId"
            element={
              <ProtectedRoute>
                <DoorPanelPage />
              </ProtectedRoute>
            }
          />

          <Route
            element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/dashboard" element={<DashboardRouter />} />
            <Route path="/board" element={<DayBoardPage />} />
            <Route path="/venues" element={<VenueListPage />} />
            <Route path="/venues/:id" element={<VenueDetailPage />} />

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
                  <ApproverDashboard />
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/users"
              element={
                <ProtectedRoute roles={['ADMIN']}>
                  <UsersPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/stats"
              element={
                <ProtectedRoute roles={['ADMIN']}>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />

            <Route path="/notifications" element={<NotificationsPage />} />
          </Route>

          <Route path="/" element={<LandingPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </NotificationProvider>
    </AuthProvider>
  );
}
