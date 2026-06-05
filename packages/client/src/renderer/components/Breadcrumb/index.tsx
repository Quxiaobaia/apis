/**
 * Breadcrumb component - reads from authStore.breadcrumb
 */
import React from 'react';
import { Breadcrumb as AntBreadcrumb } from 'antd';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../stores/auth';

const Breadcrumb: React.FC<{ style?: React.CSSProperties }> = ({ style }) => {
  const navigate = useNavigate();
  const breadcrumb = useAuthStore((s) => s.breadcrumb);

  const items = breadcrumb.map((item, index) => ({
    title: item.href && index < breadcrumb.length - 1 ? (
      <a onClick={() => navigate(item.href!)} style={{ color: '#999' }}>
        {item.name}
      </a>
    ) : (
      <span style={{ color: index === breadcrumb.length - 1 ? '#e0e0e0' : '#999' }}>
        {item.name}
      </span>
    ),
  }));

  return <AntBreadcrumb items={items} style={{ ...style }} />;
};

export default Breadcrumb;
