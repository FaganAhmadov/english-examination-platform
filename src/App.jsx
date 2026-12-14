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
import { JoinByCodePage } from './pages/public/JoinByCodePage';
import { SetupRequiredPage, UnauthorizedPage } from './pages/public/StatusPages';

import { StudentDashboard } from './pages/student/StudentDashboard';
import { ExamLibraryPage } from './pages/student/ExamLibraryPage';
import { ExamInstructionsPage } from './pages/student/ExamInstructionsPage';
import { ExamPlayerPage } from './pages/student/ExamPlayerPage';
import { StudentResultsPage } from './pages/student/StudentResultsPage';
import { StudentResultDetailPage } from './pages/student/StudentResultDetailPage';

import { TeacherDashboard } from './pages/teacher/TeacherDashboard';
import { CreateExamWizardPage } from './pages/teacher/CreateExamWizardPage';
import { ExamBuilderPage } from './pages/teacher/ExamBuilderPage';
import { ExamPreviewPage } from './pages/teacher/ExamPreviewPage';
import { GroupSessionsPage } from './pages/teacher/GroupSessionsPage';
import { WritingEvaluationPage } from './pages/teacher/WritingEvaluationPage';

import { AdminDashboard } from './pages/admin/AdminDashboard';
import { AdminUsersPage } from './pages/admin/AdminUsersPage';
import { AdminExamsPage } from './pages/admin/AdminExamsPage';
import { AdminSettingsPage } from './pages/admin/AdminSettingsPage';

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public routes */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/join" element={<JoinByCodePage />} />
              <Route path="/unauthorized" element={<UnauthorizedPage />} />
              <Route path="/setup-required" element={<SetupRequiredPage />} />
            </Route>

            {/* Full-viewport Two-Panel Examination Player (Student) */}
            <Route
              path="/exam-player/:attemptId"
              element={
                <ProtectedRoute allowedRoles={[ROLES.STUDENT, ROLES.TEACHER, ROLES.ADMIN]}>
                  <ExamPlayerPage />
                </ProtectedRoute>
              }
            />

            {/* Full-viewport Two-Panel Examination Preview (Teacher / Admin) */}
            <Route
              path="/teacher/exams/:examId/preview"
              element={
                <ProtectedRoute allowedRoles={[ROLES.TEACHER, ROLES.ADMIN]}>
                  <ExamPreviewPage />
                </ProtectedRoute>
              }
            />

            {/* Student Portal */}
            <Route
              path="/student"
              element={
                <ProtectedRoute allowedRoles={[ROLES.STUDENT, ROLES.ADMIN]}>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<StudentDashboard />} />
              <Route path="library" element={<ExamLibraryPage />} />
              <Route path="exam/:examId/instructions" element={<ExamInstructionsPage />} />
              <Route path="results" element={<StudentResultsPage />} />
              <Route path="results/:attemptId" element={<StudentResultDetailPage />} />
            </Route>

            {/* Teacher Portal */}
            <Route
              path="/teacher"
              element={
                <ProtectedRoute allowedRoles={[ROLES.TEACHER, ROLES.ADMIN]}>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<TeacherDashboard />} />
              <Route path="exams/new" element={<CreateExamWizardPage />} />
              <Route path="exams/:examId/builder" element={<ExamBuilderPage />} />
              <Route path="sessions" element={<GroupSessionsPage />} />
              <Route path="evaluations" element={<WritingEvaluationPage />} />
              <Route path="results" element={<WritingEvaluationPage />} />
            </Route>

            {/* Admin Portal */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={[ROLES.ADMIN]}>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<AdminDashboard />} />
              <Route path="users" element={<AdminUsersPage />} />
              <Route path="exams" element={<AdminExamsPage />} />
              <Route path="sessions" element={<GroupSessionsPage />} />
              <Route path="results" element={<WritingEvaluationPage />} />
              <Route path="settings" element={<AdminSettingsPage />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}
