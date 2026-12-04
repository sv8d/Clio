import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AcademicProvider } from './context/AcademicContext';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import AdminDashboard from './pages/admin/AdminDashboard';
import UsersPage from './pages/admin/UsersPage';
import CoursesPage from './pages/admin/CoursesPage';
import SchedulesPage from './pages/admin/SchedulesPage';
import LabSchedulesPage from './pages/admin/LabSchedulesPage';
import AttendancePage from './pages/admin/AttendancePage';
import SettingsPage from './pages/admin/SettingsPage';
import AnnouncementsPage from './pages/shared/AnnouncementsPage';
import NotificationsPage from './pages/shared/NotificationsPage';
import FacultyDashboard from './pages/faculty/FacultyDashboard';
import FacultyAttendancePage from './pages/faculty/FacultyAttendancePage';
import FacultyCoursesPage from './pages/faculty/FacultyCoursesPage';
import StudentDashboard from './pages/student/StudentDashboard';
import StudentSchedulePage from './pages/student/StudentSchedulePage';
import StudentAttendancePage from './pages/student/StudentAttendancePage';
import StudentCoursesPage from './pages/student/StudentCoursesPage';
import PrintStudyLoad from './pages/print/PrintStudyLoad';

function LoadingScreen() {
  return (
    <div className="flex h-screen items-center justify-center bg-limestone">
      <div className="flex flex-col items-center gap-4">
        <span className="font-display text-3xl tracking-[0.16em] text-charcoal">CLIO</span>
        <span className="h-0.5 w-12 animate-pulse bg-bronze" />
      </div>
    </div>
  );
}

const ProtectedRoute = ({ children, roles, permission }) => {
  const { user, loading } = useAuth();
  if (loading) return <LoadingScreen />;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  if (
    roles?.includes('admin') &&
    !user.isSuperAdmin &&
    permission &&
    !(user.permissions || []).includes(permission)
  ) {
    return <Navigate to="/admin" replace />;
  }
  return children;
};

const RoleRedirect = () => {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'admin') return <Navigate to="/admin" replace />;
  if (user.role === 'faculty') return <Navigate to="/faculty" replace />;
  return <Navigate to="/student" replace />;
};

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/" element={<RoleRedirect />} />

      <Route path="/print/study-load" element={
        <ProtectedRoute roles={['student']}>
          <PrintStudyLoad />
        </ProtectedRoute>
      } />

      <Route path="/admin" element={<ProtectedRoute roles={['admin']}><Layout /></ProtectedRoute>}>
        <Route index element={<AdminDashboard />} />
        <Route path="users" element={<ProtectedRoute roles={['admin']} permission="users"><UsersPage /></ProtectedRoute>} />
        <Route path="courses" element={<ProtectedRoute roles={['admin']} permission="courses"><CoursesPage /></ProtectedRoute>} />
        <Route path="schedules" element={<ProtectedRoute roles={['admin']} permission="schedules"><SchedulesPage /></ProtectedRoute>} />
        <Route path="lab-schedules" element={<ProtectedRoute roles={['admin']} permission="lab-schedules"><LabSchedulesPage /></ProtectedRoute>} />
        <Route path="attendance" element={<ProtectedRoute roles={['admin']} permission="attendance"><AttendancePage /></ProtectedRoute>} />
        <Route path="announcements" element={<ProtectedRoute roles={['admin']} permission="announcements"><AnnouncementsPage /></ProtectedRoute>} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>

      <Route path="/faculty" element={<ProtectedRoute roles={['faculty']}><Layout /></ProtectedRoute>}>
        <Route index element={<FacultyDashboard />} />
        <Route path="courses" element={<FacultyCoursesPage />} />
        <Route path="attendance" element={<FacultyAttendancePage />} />
        <Route path="announcements" element={<AnnouncementsPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
      </Route>

      <Route path="/student" element={<ProtectedRoute roles={['student']}><Layout /></ProtectedRoute>}>
        <Route index element={<StudentDashboard />} />
        <Route path="courses" element={<StudentCoursesPage />} />
        <Route path="schedule" element={<StudentSchedulePage />} />
        <Route path="attendance" element={<StudentAttendancePage />} />
        <Route path="announcements" element={<AnnouncementsPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AcademicProvider>
        <AppRoutes />
      </AcademicProvider>
    </AuthProvider>
  );
}
