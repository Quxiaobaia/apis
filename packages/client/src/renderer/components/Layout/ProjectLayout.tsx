/**
 * ProjectLayout - Project-level layout with sidebar and header
 * Wraps all project sub-pages under /projects/:projectId/*
 */
import React, { useEffect, useState } from 'react';
import { Outlet, useParams, useNavigate, useLocation } from 'react-router-dom';
import { Layout, Menu, Typography, Skeleton } from 'antd';
import type { MenuProps } from 'antd';
import {
  ApiOutlined,
  DatabaseOutlined,
  ThunderboltOutlined,
  ExperimentOutlined,
  FileTextOutlined,
  EnvironmentOutlined,
  BookOutlined,
  ImportOutlined,
  SettingOutlined,
  ShareAltOutlined,
  ClockCircleOutlined,
} from '@ant-design/icons';
import { useProjectStore } from '../../stores/project';
import { projectApi } from '../../services/project';

const { Sider, Content } = Layout;

type MenuItem = Required<MenuProps>['items'][number];

const ProjectLayout: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { currentProject, setCurrentProject } = useProjectStore();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (projectId) {
      loadProject();
    }
  }, [projectId]);

  const loadProject = async () => {
    if (!projectId) return;
    setLoading(true);
    try {
      const { data } = await projectApi.get(projectId);
      setCurrentProject(data);
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  };

  // Determine which menu item is selected
  const getSelectedKey = () => {
    const parts = location.pathname.split('/').filter(Boolean);
    // parts[0] = 'projects', parts[1] = projectId, parts[2] = sub-page
    const sub = parts[2] || 'apis';
    return sub;
  };

  const menuItems: MenuItem[] = [
    {
      type: 'group',
      label: '接口管理',
      children: [
        {
          key: 'apis',
          icon: <ApiOutlined />,
          label: '接口管理',
          onClick: () => navigate(`/projects/${projectId}/apis`),
        },
        {
          key: 'data-models',
          icon: <DatabaseOutlined />,
          label: '数据模型',
          onClick: () => navigate(`/projects/${projectId}/data-models`),
        },
        {
          key: 'debug',
          icon: <ThunderboltOutlined />,
          label: '快捷请求',
          onClick: () => navigate(`/projects/${projectId}/debug`),
        },
      ],
    },
    {
      type: 'group',
      label: '测试与 Mock',
      children: [
        {
          key: 'test-suites',
          icon: <ExperimentOutlined />,
          label: '自动化测试',
          onClick: () => navigate(`/projects/${projectId}/test-suites`),
        },
        {
          key: 'mock-logs',
          icon: <FileTextOutlined />,
          label: 'Mock 日志',
          onClick: () => navigate(`/projects/${projectId}/mock-logs`),
        },
      ],
    },
    {
      type: 'group',
      label: '项目配置',
      children: [
        {
          key: 'environments',
          icon: <EnvironmentOutlined />,
          label: '环境管理',
          onClick: () => navigate(`/projects/${projectId}/environments`),
        },
        {
          key: 'api-docs',
          icon: <BookOutlined />,
          label: 'API 文档',
          onClick: () => navigate(`/projects/${projectId}/api-docs`),
        },
        {
          key: 'data-import',
          icon: <ImportOutlined />,
          label: '数据导入',
          onClick: () => navigate(`/projects/${projectId}/data-import`),
        },
      ],
    },
    {
      type: 'group',
      label: '项目管理',
      children: [
        {
          key: 'activity',
          icon: <ClockCircleOutlined />,
          label: '动态',
          onClick: () => navigate(`/projects/${projectId}/activity`),
        },
        {
          key: 'settings',
          icon: <SettingOutlined />,
          label: '项目设置',
          onClick: () => navigate(`/projects/${projectId}/settings`),
        },
        {
          key: 'share-docs',
          icon: <ShareAltOutlined />,
          label: '分享文档',
          onClick: () => navigate(`/projects/${projectId}/share-docs`),
        },
      ],
    },
  ];

  if (loading) {
    return (
      <div style={{ padding: 24 }}>
        <Skeleton active paragraph={{ rows: 4 }} />
      </div>
    );
  }

  return (
    <Layout style={{ height: '100%', background: 'transparent' }}>
      <Sider
        width={200}
        style={{
          background: '#fff',
          borderRight: '1px solid #f0f0f0',
          overflow: 'auto',
        }}
      >
        {/* Project header */}
        <div
          style={{
            padding: '12px 16px',
            borderBottom: '1px solid #f0f0f0',
          }}
        >
          <Typography.Text strong ellipsis style={{ fontSize: 14 }}>
            {currentProject?.name || '项目'}
          </Typography.Text>
        </div>

        {/* Project navigation menu */}
        <Menu
          mode="inline"
          selectedKeys={[getSelectedKey()]}
          items={menuItems}
          style={{ borderRight: 'none' }}
        />
      </Sider>

      <Content
        style={{
          overflow: 'auto',
          background: '#f5f5f5',
          padding: 0,
        }}
      >
        <Outlet />
      </Content>
    </Layout>
  );
};

export default ProjectLayout;
