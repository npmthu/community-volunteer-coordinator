import { createBrowserRouter } from 'react-router-dom';
import { AppLayout } from './AppLayout';
import { CoordinatorRoute } from './CoordinatorRoute';
import { VolunteerRoute } from './VolunteerRoute';

import { LandingPage } from '../pages/LandingPage/LandingPage';
import { EventsPage } from '../pages/coordinator/EventsPage';
import { EventDetailPage } from '../pages/coordinator/EventDetailPage';
import { LoginPage } from '../pages/auth/LoginPage';
import { ForgotPasswordPage } from '../pages/auth/ForgotPasswordPage';
import { ResetPasswordPage } from '../pages/auth/ResetPasswordPage';
import { RegisterPage } from '../pages/auth/RegisterPage';
import { VerifyEmailPage } from '../pages/auth/VerifyEmailPage';
import { NotFoundPage } from '../pages/auth/NotFoundPage';
import { SchedulesPage } from '../pages/coordinator/SchedulesPage';
import { AttendancePage } from '../pages/coordinator/AttendancePage';
import { VolunteersPage } from '../pages/coordinator/VolunteersPage';
import { AttendanceCheckInPage } from '../pages/coordinator/AttendanceCheckInPage';
import { CoordinatorHomePage } from '../pages/coordinator/CoordinatorHomePage';
import { VolunteerShiftsPage } from '../pages/volunteer/VolunteerShiftsPage';
import { MyProfilePage } from '../pages/auth/MyProfilePage';

import { EventsManagementPage } from '../pages/coordinator/EventsManagementPage';
import { EventFormPage } from '../pages/coordinator/EventFormPage';
import { DashboardPage } from '../pages/coordinator/DashboardPage';
import { CommunicationPage } from '../pages/coordinator/CommunicationPage';
import { NotificationsPageRoute } from '../features/notifications/NotificationsPageRoute';

export const router = createBrowserRouter([
  { path: '/', element: <LandingPage /> },
  { path: '/login', element: <LoginPage /> },
  { path: '/register', element: <RegisterPage /> },
  { path: '/forgot-password', element: <ForgotPasswordPage /> },
  { path: '/verify-email', element: <VerifyEmailPage /> },
  { path: '/reset-password', element: <ResetPasswordPage /> },

  {
    element: <AppLayout />,
    children: [
      {
        element: <CoordinatorRoute />,
        children: [{ path: '/coordinator/communication', element: <CommunicationPage /> }],
      },
      {
        element: <VolunteerRoute />,
        children: [
          {
            path: '/volunteer/events',
            element: <VolunteerShiftsPage />,
          },
        ],
      },

      { path: '/events', element: <EventsPage /> },
      { path: '/events/:id', element: <EventDetailPage /> },
      { path: '/attendance/check-in', element: <AttendanceCheckInPage /> },
      { path: '/notifications', element: <NotificationsPageRoute /> },
      { path: '/profile', element: <MyProfilePage /> },

      {
        element: <CoordinatorRoute />,
        children: [
          {
            path: '/coordinator/homepage',
            element: <CoordinatorHomePage />,
          },
          { path: '/coordinator/events', element: <EventsManagementPage /> },
          { path: '/coordinator/events/:id', element: <EventDetailPage /> },
          { path: '/coordinator/events/new', element: <EventFormPage /> },
          { path: '/coordinator/events/:id/edit', element: <EventFormPage /> },
          { path: '/coordinator/events/:id/roster', element: <AttendancePage /> },
          { path: '/coordinator/schedules', element: <SchedulesPage /> },
          { path: '/coordinator/attendance', element: <AttendancePage /> },
          { path: '/coordinator/volunteers', element: <VolunteersPage /> },
          { path: '/coordinator/dashboard', element: <DashboardPage /> },
          {
            path: '/coordinator/events/:id/shifts',
            element: <EventDetailPage />,
          },
        ],
      },

      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);

export const NOTIFICATIONS_ROUTE = '/notifications';

export function navigateToUrl(url: string, navigate?: (to: string) => void): void {
  if (navigate) {
    navigate(url);
    return;
  }
  window.location.assign(url);
}
