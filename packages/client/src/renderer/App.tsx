/**
 * Root App component with routing
 */
import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './stores/auth';
import ThemeProvider from './components/ThemeProvider';
import MainLayout from './components/Layout/MainLayout';
import LoginPage from './pages/Login';
import DashboardPage from './pages/Dashboard';
import GroupPage from './pages/Group';
import ProjectLayout from './components/Layout/ProjectLayout';
import ApiManagerPage from './pages/Project/ApiManager';
import DataModelPage from './pages/Project/DataModel';
import SettingsPage from './pages/Settings';
import ProjectSettingsPage from './pages/Project/Settings';
import ShareDocsPage from './pages/Project/ShareDocs';
import ActivityPage from './pages/Project/Activity';
import RequestDebugPage from './pages/RequestDebug';
import EnvironmentPage from './pages/Environments';
import MockLogsPage from './pages/MockLogs';
import TestSuitePage from './pages/TestSuite';
import ApiDocsPage from './pages/ApiDocs';
import DataImportPage from './pages/DataImport';

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated } = useAuthStore();
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
};

const App: React.FC = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        {/* Redirect / and /dashboard to /group */}
        <Route path="/" element={<Navigate to="/group" replace />} />
        <Route path="/dashboard" element={<Navigate to="/group" replace />} />

        {/* Group page: YApi style team page */}
        <Route
          path="/group"
          element={
            <ProtectedRoute>
              <ThemeProvider>
                <MainLayout />
              </ThemeProvider>
            </ProtectedRoute>
          }
        >
          <Route index element={<GroupPage />} />
        </Route>

        <Route
          path="/group/:teamId"
          element={
            <ProtectedRoute>
              <ThemeProvider>
                <MainLayout />
              </ThemeProvider>
            </ProtectedRoute>
          }
        >
          <Route index element={<GroupPage />} />
        </Route>

        {/* Team routes (legacy, redirect to group) */}
        <Route path="/team/:teamId" element={<Navigate to="/group/:teamId" replace />} />

        {/* Project routes - wrapped in ProjectLayout */}
        <Route
          path="/projects/:projectId"
          element={
            <ProtectedRoute>
              <ThemeProvider>
                <ProjectLayout />
              </ThemeProvider>
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="apis" replace />} />
          <Route path="apis" element={<ApiManagerPage />} />
          <Route path="data-models" element={<DataModelPage />} />
          <Route path="debug" element={<RequestDebugPage />} />
          <Route path="test-suites" element={<TestSuitePage />} />
          <Route path="mock-logs" element={<MockLogsPage />} />
          <Route path="environments" element={<EnvironmentPage />} />
          <Route path="api-docs" element={<ApiDocsPage />} />
          <Route path="data-import" element={<DataImportPage />} />
          <Route path="settings" element={<ProjectSettingsPage />} />
          <Route path="share-docs" element={<ShareDocsPage />} />
          <Route path="activity" element={<ActivityPage />} />
        </Route>

        {/* Settings */}
        <Route
          path="/settings"
          element={
            <ProtectedRoute>
              <ThemeProvider>
                <MainLayout />
              </ThemeProvider>
            </ProtectedRoute>
          }
        >
          <Route index element={<SettingsPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
};

export default App;
