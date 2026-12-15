import React from 'react';
import { useAuth } from '../context/AuthContext';
import { OrganizerDashboard } from './OrganizerDashboard';
import { ApprovalsPage } from './ApprovalsPage';
import { AdminUsersPage } from './AdminUsersPage';

export function DashboardPage() {
  const { user } = useAuth();
  if (!user) return null;

  if (user.role === 'HOD' || user.role === 'PRINCIPAL' || user.role === 'VENUE_INCHARGE') {
    return <ApprovalsPage />;
  }
  if (user.role === 'ADMIN') {
    return <AdminUsersPage />;
  }
  return <OrganizerDashboard />;
}
