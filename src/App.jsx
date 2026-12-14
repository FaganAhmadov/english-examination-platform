import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { PublicLayout } from './layouts/PublicLayout';
import { DashboardLayout } from './layouts/DashboardLayout';
import { ProtectedRoute } from './components/common/ProtectedRoute';
import { ROLES } from './config/constants';

import { LandingPage } from './pages/public/LandingPage';
import { LoginPage } from './pages/public/LoginPage';
import { RegisterPage } from './pages/public/RegisterPage';
import { SetupRequiredPage, UnauthorizedPage } from './pages/public/StatusPages';

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<PublicLayout />}>
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/unauthorized" element={<UnauthorizedPage />} />
              <Route path="/setup-required" element={<SetupRequiredPage />} />
            </Route>

            <Route
              path="/student/*"
              element={
                <ProtectedRoute allowedRoles={[ROLES.STUDENT, ROLES.ADMIN]}>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<div className="text-sm text-slate-600">Student Dashboard (initializing...)</div>} />
            </Route>

            <Route
              path="/teacher/*"
              element={
                <ProtectedRoute allowedRoles={[ROLES.TEACHER, ROLES.ADMIN]}>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<div className="text-sm text-slate-600">Teacher Dashboard (initializing...)</div>} />
            </Route>

            <Route
              path="/admin/*"
              element={
                <ProtectedRoute allowedRoles={[ROLES.ADMIN]}>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<div className="text-sm text-slate-600">Admin Dashboard (initializing...)</div>} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}
