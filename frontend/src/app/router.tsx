import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AppLayout } from './AppLayout';
import { CoordinatorRoute } from './CoordinatorRoute';
import { AuthenticatedRoute } from './AuthenticatedRoute';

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
// import { VolunteerLandingPage } from '../pages/VolunteerLandingPage';

import { EventsManagementPage } from '../features/coordinator/events/EventsManagementPage';
import { EventFormPage } from '../features/coordinator/events/EventFormPage';
import { MyProfilePage } from '../features/profile/MyProfilePage';

export const router = createBrowserRouter([
  // Các trang xác thực không dùng AppLayout
  { path: '/login', element: <LoginPage /> },
  { path: '/register', element: <RegisterPage /> },
  { path: '/forgot-password', element: <ForgotPasswordPage /> },
  { path: '/verify-email', element: <VerifyEmailPage /> },
  { path: '/reset-password', element: <ResetPasswordPage /> },

  // Các trang chính dùng AppLayout
  {
    element: <AppLayout />,
    children: [
      { path: '/', element: <LandingPage /> },

      // Trang đầu tiên sau khi Volunteer đăng nhập
      // { path: '/volunteer', element: <VolunteerLandingPage /> },

      // Trang Volunteer xem danh sách sự kiện
      { path: '/events', element: <EventsPage /> },
      { path: '/events/:id', element: <EventDetailPage /> },
      { path: '/attendance/check-in', element: <AttendanceCheckInPage /> },

      {
        element: <AuthenticatedRoute />,
        children: [
          { path: '/profile', element: <MyProfilePage /> },
          { path: '/coordinator/profile', element: <Navigate to="/profile" replace /> },
        ],
      },

      // Chỉ các trang Coordinator mới nằm trong CoordinatorRoute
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

      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
