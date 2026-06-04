/**
 * Dashboard page - Overview of recent projects and teams
 */
import React, { useEffect } from 'react';
import { Card, Row, Col, Typography, List, Button, Space, Statistic } from 'antd';
import {
  PlusOutlined,
  ProjectOutlined,
  TeamOutlined,
  ApiOutlined,
  ImportOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useProjectStore } from '../../stores/project';
import { projectApi } from '../../services/project';

const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { projectList, setProjectList } = useProjectStore();

  useEffect(() => {
    loadProjects();
  }, []);

  const loadProjects = async () => {
    try {
      const { data } = await projectApi.list();
      setProjectList(data);
    } catch (error) {
      console.error('Failed to load projects:', error);
    }
  };

  return (
    <div>
      <Typography.Title level={4} style={{ marginBottom: 24 }}>
        Dashboard
      </Typography.Title>

      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col span={8}>
          <Card>
            <Statistic title="Projects" value={projectList.length} prefix={<ProjectOutlined />} />
          </Card>
        </Col>
        <Col span={8}>
          <Card>
            <Statistic title="API Endpoints" value={0} prefix={<ApiOutlined />} />
          </Card>
        </Col>
        <Col span={8}>
          <Card>
            <Statistic title="Teams" value={0} prefix={<TeamOutlined />} />
          </Card>
        </Col>
      </Row>

      <Card
        title="Recent Projects"
        extra={
          <Space>
            <Button icon={<ImportOutlined />}>Import</Button>
            <Button type="primary" icon={<PlusOutlined />}>
              New Project
            </Button>
          </Space>
        }
      >
        <List
          dataSource={projectList}
          locale={{ emptyText: 'No projects yet. Create your first project!' }}
          renderItem={(project) => (
            <List.Item
              style={{ cursor: 'pointer' }}
              onClick={() => navigate(`/project/${project._id}`)}
            >
              <List.Item.Meta
                avatar={<ProjectOutlined style={{ fontSize: 24, color: '#1677ff' }} />}
                title={project.name}
                description={project.description || 'No description'}
              />
            </List.Item>
          )}
        />
      </Card>
    </div>
  );
};

export default DashboardPage;
