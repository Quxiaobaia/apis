/**
 * Home page - Landing page for guests, redirects to group for authenticated users
 */
import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../stores/auth';
import { useGroupStore } from '../../stores/group';

const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const fetchGroupList = useGroupStore((s) => s.fetchGroupList);
  const groupList = useGroupStore((s) => s.groupList);

  useEffect(() => {
    if (isAuthenticated) {
      fetchGroupList();
    }
  }, [isAuthenticated, fetchGroupList]);

  useEffect(() => {
    if (groupList.length > 0) {
      navigate(`/group/${groupList[0]._id}`, { replace: true });
    }
  }, [groupList, navigate]);

  return (
    <div style={{
      height: '100vh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      color: '#fff',
    }}>
      <h1 style={{ fontSize: 48, fontWeight: 200, letterSpacing: 8, margin: 0 }}>YAPI</h1>
      <p style={{ marginTop: 16, fontSize: 16, opacity: 0.8 }}>API 管理协作平台</p>
    </div>
  );
};

export default HomePage;
