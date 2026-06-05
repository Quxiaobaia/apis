/**
 * Main Layout - YApi-style dark sidebar + header breadcrumb + content area
 */
import React from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { Layout, Menu, Typography, Avatar, Dropdown, Space, message } from 'antd';
import {
  HomeOutlined,
  SettingOutlined,
  UserOutlined,
  LogoutOutlined,
  ApiOutlined,
  SearchOutlined,
  StarOutlined,
  PlusOutlined,
  QuestionCircleOutlined,
} from '@ant-design/icons';
import { useAuthStore } from '../../stores/auth';
import { useGroupStore } from '../../stores/group';
import { authApi } from '../../services/auth';
import Breadcrumb from '../Breadcrumb';

const { Header, Sider, Content } = Layout;

const MainLayout: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout, studyTip, finishStudy } = useAuthStore();
  const groupList = useGroupStore((s) => s.groupList);

  const handleLogout = async () => {
    try {
      await authApi.logout();
    } catch {
      /* ignore */
    }
    logout();
    navigate('/login');
    message.success('已退出登录');
  };

  // Build sidebar group menu items
  const groupMenuItems = groupList.map((group) => ({
    key: `/group/${group._id}`,
    icon: <HomeOutlined />,
    label: group.group_name,
  }));

  const userMenuItems = [
    {
      key: 'profile',
      icon: <UserOutlined />,
      label: '个人中心',
      onClick: () => navigate(`/user/profile/${user?._id}`),
    },
    ...(user?.role === 'admin'
      ? [
          {
            key: 'userlist',
            icon: <SettingOutlined />,
            label: '用户管理',
            onClick: () => navigate('/user/list'),
          },
        ]
      : []),
    { type: 'divider' as const },
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: '退出登录',
      danger: true,
      onClick: handleLogout,
    },
  ];

  return (
    <Layout style={{ height: '100vh' }}>
      {/* Sidebar */}
      <Sider
        width={240}
        style={{
          background: '#373d41',
          borderRight: 'none',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {/* Logo */}
        <div
          style={{
            height: 48,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderBottom: '1px solid rgba(255,255,255,0.08)',
            flexShrink: 0,
          }}
        >
          <ApiOutlined style={{ fontSize: 22, color: '#2395f1', marginRight: 8 }} />
          <Typography.Text strong style={{ fontSize: 16, color: '#e0e0e0' }}>
            YApi
          </Typography.Text>
        </div>

        {/* Group list */}
        <div style={{ flex: 1, overflow: 'auto' }}>
          <Menu
            mode="inline"
            selectedKeys={[location.pathname]}
            items={[
              ...groupMenuItems,
              ...(groupList.length > 0 ? [{ type: 'divider' as const, key: '_div1' }] : []),
              { key: '/follow', icon: <StarOutlined />, label: '我的关注' },
              { key: '/add-project', icon: <PlusOutlined />, label: '新建项目' },
            ]}
            onClick={({ key }) => navigate(key)}
            style={{ borderRight: 'none', background: 'transparent' }}
            theme="dark"
          />
        </div>

        {/* Bottom actions */}
        <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', flexShrink: 0 }}>
          <Menu
            mode="inline"
            selectedKeys={[]}
            items={[
              { key: 'help', icon: <QuestionCircleOutlined />, label: '使用文档' },
            ]}
            style={{ borderRight: 'none' }}
            theme="dark"
          />
        </div>
      </Sider>

      {/* Header + Content */}
      <Layout>
        <Header
          style={{
            background: '#32363a',
            padding: '0 24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: 'none',
            height: 48,
          }}
        >
          <Breadcrumb style={{ flex: 1 }} />
          <Dropdown menu={{ items: userMenuItems }} placement="bottomRight">
            <Space style={{ cursor: 'pointer', flexShrink: 0 }}>
              <Avatar
                size="small"
                icon={<UserOutlined />}
                style={{ backgroundColor: '#2395f1' }}
              />
              <Typography.Text style={{ color: '#e0e0e0' }}>
                {user?.username || 'User'}
              </Typography.Text>
            </Space>
          </Dropdown>
        </Header>
        <Content style={{ padding: 0, overflow: 'auto', background: '#f5f5f5' }}>
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
};

export default MainLayout;
