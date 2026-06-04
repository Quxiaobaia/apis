/**
 * Main Layout component - Sidebar + Header + Content
 */
import React, { useEffect, useState } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { Layout, Menu, Typography, Avatar, Dropdown, Space, message, Button, Modal, Input } from 'antd';
import {
  HomeOutlined,
  TeamOutlined,
  SettingOutlined,
  UserOutlined,
  LogoutOutlined,
  PlusOutlined,
  StarOutlined,
  ClockCircleOutlined,
  ApiOutlined,
} from '@ant-design/icons';
import { useAuthStore } from '../../stores/auth';
import { teamApi } from '../../services/team';
import type { ITeam } from '../../services/team';
import { followApi } from '../../services/follow';
import type { IFollow } from '../../services/follow';

const { Header, Sider, Content } = Layout;

type MenuItem = {
  key: string;
  icon: React.ReactNode;
  label: React.ReactNode;
  children?: MenuItem[];
  type?: 'group';
};

const MainLayout: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuthStore();
  const [teams, setTeams] = useState<ITeam[]>([]);
  const [follows, setFollows] = useState<IFollow[]>([]);
  const [teamCreateOpen, setTeamCreateOpen] = useState(false);
  const [teamCreateName, setTeamCreateName] = useState('');
  const [teamCreating, setTeamCreating] = useState(false);

  // Load teams for sidebar
  useEffect(() => {
    loadTeams();
    loadFollows();
  }, []);

  const loadTeams = async () => {
    try {
      const res = await teamApi.list();
      setTeams(res.data as ITeam[]);
    } catch {
      // silent
    }
  };

  const loadFollows = async () => {
    try {
      const res = await followApi.list();
      setFollows(res.data as IFollow[]);
    } catch {
      // silent - follow API may not exist yet
    }
  };

  const handleTeamCreate = async () => {
    if (!teamCreateName.trim()) return;
    setTeamCreating(true);
    try {
      await teamApi.create({ name: teamCreateName.trim() });
      setTeamCreateOpen(false);
      setTeamCreateName('');
      message.success('团队创建成功');
      await loadTeams();
    } catch (err: any) {
      const msg = err?.response?.data?.message || '团队创建失败';
      message.error(msg);
    } finally {
      setTeamCreating(false);
    }
  };

  // Detect active team from URL
  const urlParts = location.pathname.split('/').filter(Boolean);
  const activeTeamId = urlParts[0] === 'group' ? urlParts[1] : undefined;

  const selectedKey = (() => {
    const parts = location.pathname.split('/').filter(Boolean);
    // If on group detail page, highlight the team
    if (parts[0] === 'group' && parts[1]) {
      return '/group:' + parts[1];
    }
    // If on project page, don't highlight team menu
    if (parts[0] === 'projects' && parts[1]) {
      return '/group';
    }
    return '/group';
  })();

  const handleMenuClick = (info: { key: string }) => {
    if (info.key.startsWith('/group:')) {
      const teamId = info.key.replace('/group:', '');
      navigate(`/group/${teamId}`);
      return;
    }
    navigate(info.key);
  };

  // Build menu items dynamically
  const teamChildren: MenuItem[] = teams.map((t) => ({
    key: '/group:' + t._id,
    icon: <TeamOutlined />,
    label: t.name,
  }));

  const followChildren: MenuItem[] = follows.map((f) => ({
    key: '/projects/' + f.projectId + '/apis',
    icon: <StarOutlined />,
    label: f.projectName,
  }));

  const menuItems: MenuItem[] = [
    {
      key: '/group',
      icon: <HomeOutlined />,
      label: '首页',
    },
    {
      key: 'teams-group',
      icon: <TeamOutlined />,
      label: '我的团队',
      children: teamChildren,
      type: 'group' as const,
    },
    ...(follows.length > 0
      ? [{
          key: 'follows-group',
          icon: <StarOutlined />,
          label: '关注的项目',
          children: followChildren,
          type: 'group' as const,
        } as MenuItem]
      : []),
  ];

  // Separate the "+ 新建团队" menu item
  const bottomItems: MenuItem[] = [
    {
      key: 'div1',
      icon: null,
      label: null,
    },
    {
      key: '/settings',
      icon: <SettingOutlined />,
      label: '设置',
    },
  ];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const userMenuItems = [
    {
      key: 'settings',
      icon: <SettingOutlined />,
      label: '设置',
      onClick: () => navigate('/settings'),
    },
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
      <Sider
        width={220}
        style={{
          background: '#fff',
          borderRight: '1px solid #f0f0f0',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* Logo */}
        <div
          style={{
            height: 48,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderBottom: '1px solid #f0f0f0',
            flexShrink: 0,
          }}
        >
          <ApiOutlined style={{ fontSize: 20, color: '#1677ff', marginRight: 8 }} />
          <Typography.Text strong style={{ fontSize: 16 }}>
            APIs
          </Typography.Text>
        </div>

        {/* Main menu */}
        <Menu
          mode="inline"
          selectedKeys={[selectedKey]}
          items={menuItems as any}
          onClick={handleMenuClick}
          style={{ borderRight: 'none', flex: 1, overflow: 'auto' }}
        />

        {/* New team button */}
        <div style={{ padding: '0 16px 8px', borderRight: 'none', flexShrink: 0 }}>
          <Button
            type="dashed"
            icon={<PlusOutlined />}
            block
            onClick={() => setTeamCreateOpen(true)}
            style={{ color: '#8c8c8c' }}
          >
            新建团队
          </Button>
        </div>

        {/* Bottom menu */}
        <div style={{ borderTop: '1px solid #f0f0f0', flexShrink: 0 }}>
          <Menu
            mode="inline"
            selectedKeys={[]}
            items={[
              {
                key: '/settings',
                icon: <SettingOutlined />,
                label: '设置',
              },
            ]}
            onClick={handleMenuClick}
            style={{ borderRight: 'none' }}
          />
        </div>
      </Sider>

      <Layout>
        <Header
          style={{
            background: '#fff',
            padding: '0 24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            borderBottom: '1px solid #f0f0f0',
            height: 48,
          }}
        >
          <Dropdown menu={{ items: userMenuItems }} placement="bottomRight">
            <Space style={{ cursor: 'pointer' }}>
              <Avatar size="small" icon={<UserOutlined />} src={user?.avatar} />
              <Typography.Text>{user?.username || 'User'}</Typography.Text>
            </Space>
          </Dropdown>
        </Header>
        <Content
          style={{
            padding: 24,
            overflow: 'auto',
            background: '#f5f5f5',
          }}
        >
          <Outlet />
        </Content>
      </Layout>

      {/* Create team modal */}
      <Modal
        title="新建团队"
        open={teamCreateOpen}
        onOk={handleTeamCreate}
        onCancel={() => {
          setTeamCreateOpen(false);
          setTeamCreateName('');
        }}
        confirmLoading={teamCreating}
        okText="创建"
        cancelText="取消"
      >
        <div style={{ marginBottom: 8 }}>
          <Typography.Text strong>团队名称</Typography.Text>
          <Input
            placeholder="请输入团队名称"
            value={teamCreateName}
            onChange={(e) => setTeamCreateName(e.target.value)}
            style={{ marginTop: 4 }}
          />
        </div>
      </Modal>
    </Layout>
  );
};

export default MainLayout;
