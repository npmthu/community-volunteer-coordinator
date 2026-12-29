import { createBrowserRouter } from 'react-router-dom';
import { AppLayout } from './AppLayout';
import { CoordinatorRoute } from './CoordinatorRoute';
import { VolunteerRoute } from './VolunteerRoute';

import { LandingPage } from '../pages/LandingPage/LandingPage';
import { EventsPage } from '../pages/EventsPage';
import { EventDetailPage } from '../pages/EventDetailPage';
import { LoginPage } from '../pages/LoginPage';
import { ForgotPasswordPage } from '../pages/ForgotPasswordPage';
import { ResetPasswordPage } from '../pages/ResetPasswordPage';
import { RegisterPage } from '../pages/RegisterPage';
import { VerifyEmailPage } from '../pages/VerifyEmailPage';
import { NotFoundPage } from '../pages/NotFoundPage';
import { SchedulesPage } from '../pages/SchedulesPage';
import { AttendancePage } from '../pages/AttendancePage';
import { VolunteersPage } from '../pages/VolunteersPage';
import { AttendanceCheckInPage } from '../pages/AttendanceCheckInPage';
import { VolunteerHomePage } from '../pages/HomePage/VolunteerHomePage';
import { CoordinatorHomePage } from '../pages/HomePage/CoordinatorHomePage';
import { VolunteerShiftsPage } from '../pages/VolunteerShiftsPage';
import { MyProfilePage } from '../features/profile/MyProfilePage';

import { EventsManagementPage } from '../features/coordinator/events/EventsManagementPage';
import { EventFormPage } from '../features/coordinator/events/EventFormPage';
import { DashboardPage } from '../features/dashboard/DashboardPage';
import { NotificationsPageRoute } from '../features/notifications/NotificationsPageRoute';
import { CommunicationPage } from '../features/communication/CommunicationPage';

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
            path: '/volunteer/homepage',
            element: <VolunteerHomePage />,
          },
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
