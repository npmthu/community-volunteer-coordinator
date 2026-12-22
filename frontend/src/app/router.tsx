import { createBrowserRouter } from 'react-router-dom';
import { AppLayout } from './AppLayout';
import { CoordinatorRoute } from './CoordinatorRoute';
import { VolunteerRoute } from './VolunteerRoute';

import { LandingPage } from '../pages/LandingPage';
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
import { AttendanceCheckInPage } from '../pages/AttendanceCheckInPage';
import { VolunteerHomePage } from '../pages/VolunteerHomePage';
import { CoordinatorHomePage } from '../pages/CoordinatorHomePage';

import { EventsManagementPage } from '../features/coordinator/events/EventsManagementPage';
import { EventFormPage } from '../features/coordinator/events/EventFormPage';
import { DashboardPage } from '../features/dashboard/DashboardPage';
import { NotificationsPageRoute } from '../features/notifications/NotificationsPageRoute';

export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  { path: '/register', element: <RegisterPage /> },
  { path: '/forgot-password', element: <ForgotPasswordPage /> },
  { path: '/verify-email', element: <VerifyEmailPage /> },
  { path: '/reset-password', element: <ResetPasswordPage /> },

  {
    element: <AppLayout />,
    children: [
      { path: '/', element: <LandingPage /> },

      {
        element: <VolunteerRoute />,
        children: [
          {
            path: '/volunteer/homepage',
            element: <VolunteerHomePage />,
          },
        ],
      },

      { path: '/events', element: <EventsPage /> },
      // TODO (Dashboard): '/events/:id' is still referenced in:
      // - src/features/dashboard/operations/AttentionRequired.tsx:149
      // - src/features/dashboard/overview/UpcomingEventsTable.tsx:120, 155
      // PublicEventDetailPage does not exist; EventDetailPage is now available at
      // '/coordinator/events/:id/shifts'.
      // Keep this route commented out. Dashboard links will be updated in a follow-up PR
      // per Athule's request.
      // { path: '/events/:id', element: <PublicEventDetailPage /> },
      { path: '/attendance/check-in', element: <AttendanceCheckInPage /> },
      { path: '/notifications', element: <NotificationsPageRoute /> },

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
