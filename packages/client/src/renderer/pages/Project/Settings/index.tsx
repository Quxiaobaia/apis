/**
 * Project Settings page - tabs for env, token, mock, config
 */
import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Card, Tabs } from 'antd';
import ProjectMessage from './ProjectMessage';
import ProjectEnv from './ProjectEnv';
import ProjectToken from './ProjectToken';
import ProjectMock from './ProjectMock';
import { useProjectStore } from '../../../stores/project';

const SettingsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { currProject, getProject } = useProjectStore();

  useEffect(() => {
    if (id) {
      getProject(Number(id));
    }
  }, [id, getProject]);

  return (
    <div style={{ padding: 24 }}>
      <Tabs
        items={[
          { key: 'config', label: '项目配置', children: <ProjectMessage /> },
          { key: 'env', label: '环境配置', children: <ProjectEnv /> },
          { key: 'token', label: 'Token', children: <ProjectToken /> },
          { key: 'mock', label: '全局Mock脚本', children: <ProjectMock /> },
        ]}
      />
    </div>
  );
};

export default SettingsPage;
