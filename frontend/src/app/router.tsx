import { createBrowserRouter } from 'react-router-dom';
import { AppLayout } from './AppLayout';
import { CoordinatorRoute } from './CoordinatorRoute';
import { LandingPage } from '../pages/LandingPage';
import { EventsPage } from '../pages/EventsPage';
import { EventDetailPage } from '../pages/EventDetailPage';
import { LoginPage } from '../pages/LoginPage';
import { RegisterPage } from '../pages/RegisterPage';
import { NotFoundPage } from '../pages/NotFoundPage';
import { SchedulesPage } from '../pages/SchedulesPage';
import { AttendancePage } from '../pages/AttendancePage';
import { AttendanceCheckInPage } from '../pages/AttendanceCheckInPage';
import { EventsManagementPage } from '../features/coordinator/events/EventsManagementPage';
import { EventFormPage } from '../features/coordinator/events/EventFormPage';

export const router = createBrowserRouter([
  // Login page: không sử dụng AppLayout
  { path: '/login', element: <LoginPage /> },

  // Các trang còn lại vẫn sử dụng AppLayout
  {
    element: <AppLayout />,
    children: [
      { path: '/', element: <LandingPage /> },
      { path: '/events', element: <EventsPage /> },
      { path: '/events/:id', element: <EventDetailPage /> },
      { path: '/attendance/check-in', element: <AttendanceCheckInPage /> },
      {
        element: <CoordinatorRoute />,
        children: [
          { path: '/coordinator/events', element: <EventsManagementPage /> },
          { path: '/coordinator/events/new', element: <EventFormPage /> },
          { path: '/coordinator/events/:id/edit', element: <EventFormPage /> },
          { path: '/coordinator/events/:id/roster', element: <AttendancePage /> },
          { path: '/coordinator/schedules', element: <SchedulesPage /> },
          { path: '/attendance', element: <AttendancePage /> },
        ],
      },
      { path: '/register', element: <RegisterPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
