/**
 * Root App component with full route tree
 */
import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './stores/auth';
import { useGroupStore } from './stores/group';
import ThemeProvider from './components/ThemeProvider';
import AuthGuard from './components/AuthGuard';
import MainLayout from './components/Layout/MainLayout';
import LoginPage from './pages/Login';
import GroupPage from './pages/Group';
import ProjectPage from './pages/Project';
import InterfacePage from './pages/Project/Interface';
import InterfaceList from './pages/Project/Interface/InterfaceList';
import InterfaceContent from './pages/Project/Interface/InterfaceContent';
import InterfaceEditForm from './pages/Project/Interface/InterfaceEditForm';
import InterfaceColContent from './pages/Project/Interface/InterfaceCol/InterfaceColContent';
import InterfaceCaseContent from './pages/Project/Interface/InterfaceCol/InterfaceCaseContent';
import ActivityPage from './pages/Project/Activity';
import DataPage from './pages/Project/Data';
import MembersPage from './pages/Project/Members';
import SettingsPage from './pages/Project/Settings';
import RunPage from './pages/Project/Interface/Run';
import ProfilePage from './pages/User/Profile';
import UserListPage from './pages/User/List';
import FollowsPage from './pages/Follows';
import AddProjectPage from './pages/AddProject';

/** Placeholder for pages not yet migrated */
const PlaceholderPage: React.FC<{ title: string }> = ({ title }) => (
  <div style={{ padding: 40, textAlign: 'center', color: '#999' }}>
    <h2>{title}</h2>
    <p>页面正在建设中...</p>
  </div>
);

/** Group redirect handler */
const GroupRedirect: React.FC = () => {
  const fetchGroupList = useGroupStore((s) => s.fetchGroupList);
  const groupList = useGroupStore((s) => s.groupList);

  useEffect(() => {
    fetchGroupList();
  }, [fetchGroupList]);

  if (groupList.length > 0) {
    return <Navigate to={`/group/${groupList[0]._id}`} replace />;
  }

  return <PlaceholderPage title="首页" />;
};

/** User redirect - redirect /user/profile (no uid) to current user profile */
const UserProfileRedirect: React.FC = () => {
  const uid = useAuthStore((s) => s.user?._id);
  if (uid) {
    return <Navigate to={`/user/profile/${uid}`} replace />;
  }
  return <Navigate to="/" replace />;
};

const App: React.FC = () => {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  // 注意：checkLoginStatus() 不在此调用
  // AuthGuard 负责首次认证检查，避免重复请求

  return (
    <BrowserRouter>
      <Routes>
        {/* Public */}
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/"
          element={
            isAuthenticated ? <Navigate to="/group" replace /> : <Navigate to="/login" replace />
          }
        />

        {/* Protected routes under MainLayout */}
        <Route
          element={
            <AuthGuard>
              <ThemeProvider>
                <MainLayout />
              </ThemeProvider>
             </AuthGuard>
          }
        >
          {/* Group */}
          <Route path="/group" element={<GroupRedirect />} />
          <Route path="/group/:groupId" element={<GroupPage />} />

          {/* Project - nested routes */}
          <Route path="/project/:id" element={<ProjectPage />}>
            <Route index element={<Navigate to="interface/api" replace />} />
            <Route path="interface" element={<InterfacePage />}>
              <Route path=":action" element={<InterfaceList />} />
              <Route path=":action/:actionId" element={<InterfaceContent />} />
              <Route path="edit/:actionId" element={<InterfaceEditForm />} />
              <Route path="col/:actionId" element={<InterfaceColContent />} />
              <Route path="case/:actionId" element={<InterfaceCaseContent />} />
              <Route path="run/:actionId" element={<RunPage />} />
            </Route>
            <Route path="activity" element={<ActivityPage />} />
            <Route path="data" element={<DataPage />} />
            <Route path="members" element={<MembersPage />} />
            <Route path="setting" element={<SettingsPage />} />
          </Route>

          {/* User */}
          <Route path="/user" element={<Navigate to="/user/profile" replace />} />
          <Route path="/user/profile" element={<UserProfileRedirect />} />
          <Route path="/user/profile/:uid" element={<ProfilePage />} />
          <Route path="/user/list" element={<UserListPage />} />

          {/* Follows */}
          <Route path="/follow" element={<FollowsPage />} />

          {/* Add Project */}
          <Route path="/add-project" element={<AddProjectPage />} />
        </Route>

        {/* 404 */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
};

export default App;
