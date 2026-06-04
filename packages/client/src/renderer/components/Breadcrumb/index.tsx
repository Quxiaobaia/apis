/**
 * Breadcrumb component - YApi style page navigation
 */
import React from 'react';
import { Breadcrumb as AntBreadcrumb } from 'antd';
import { useLocation, useNavigate } from 'react-router-dom';
import { HomeOutlined, TeamOutlined, FolderOutlined, ApiOutlined } from '@ant-design/icons';
import type { ItemType } from 'antd/es/breadcrumb/Breadcrumb';

/**
 * Route -> breadcrumb mapping
 */
const routeMap: Record<string, { icon?: React.ReactNode; label: string }> = {
  '/dashboard': { icon: <HomeOutlined />, label: '首页' },
  '/team': { icon: <TeamOutlined />, label: '团队' },
  '/projects': { icon: <FolderOutlined />, label: '项目' },
  '/apis': { icon: <ApiOutlined />, label: '接口管理' },
  '/data-models': { label: '数据模型' },
  '/debug': { label: '快捷请求' },
  '/test-suites': { label: '自动化测试' },
  '/mock-logs': { label: 'Mock 日志' },
  '/environments': { label: '环境管理' },
  '/api-docs': { label: 'API 文档' },
  '/data-import': { label: '数据导入' },
  '/activity': { label: '动态' },
  '/settings': { label: '项目设置' },
  '/share-docs': { label: '分享文档' },
};

const Breadcrumb: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const parts = location.pathname.split('/').filter(Boolean);

  const items: ItemType[] = [];

  // Always start with dashboard
  items.push({
    title: (
      <span
        onClick={() => navigate('/dashboard')}
        style={{ cursor: 'pointer' }}
      >
        <HomeOutlined /> 首页
      </span>
    ),
  });

  // Build breadcrumb from URL parts
  let accumulated = '';
  for (let i = 0; i < parts.length; i++) {
    accumulated += '/' + parts[i];
    const route = routeMap[accumulated];

    if (route) {
      const isLast = i === parts.length - 1;
      items.push({
        title: isLast ? (
          <span>{route.icon} {route.label}</span>
        ) : (
          <span
            onClick={() => navigate(accumulated)}
            style={{ cursor: 'pointer' }}
          >
            {route.icon} {route.label}
          </span>
        ),
      });
    } else {
      // For dynamic segments like teamId or projectId, just show the ID
      const isLast = i === parts.length - 1;
      items.push({
        title: isLast ? <span>{parts[i]}</span> : <span>{parts[i]}</span>,
      });
    }
  }

  return (
    <AntBreadcrumb
      items={items}
      style={{ marginBottom: 16, fontSize: 13 }}
    />
  );
};

export default Breadcrumb;
