/**
 * Project page - API design workspace
 */
import React, { useEffect } from 'react';
import { Row, Col, Card, Typography, Tree, Button, Empty, Spin, Space } from 'antd';
import { PlusOutlined, FolderOutlined, BugOutlined, EnvironmentOutlined } from '@ant-design/icons';
import { useParams, useNavigate } from 'react-router-dom';
import ApiMethodBadge from '../../components/ApiMethodBadge/ApiMethodBadge';
import { useEndpointStore } from '../../stores/endpoint';
import { useProjectStore } from '../../stores/project';
import { projectApi } from '../../services/project';

const ProjectPage: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const { currentProject, setCurrentProject } = useProjectStore();
  const { groups, endpoints, selectedEndpointId, selectEndpoint } = useEndpointStore();

  useEffect(() => {
    if (projectId) {
      loadProject();
    }
  }, [projectId]);

  const loadProject = async () => {
    if (!projectId) return;
    try {
      const { data } = await projectApi.get(projectId);
      setCurrentProject(data);
    } catch (error) {
      console.error('Failed to load project:', error);
    }
  };

  // Build tree data from groups and endpoints
  const treeData = groups.map((group) => ({
    key: group._id,
    title: (
      <span>
        <FolderOutlined style={{ marginRight: 4, color: '#faad14' }} />
        {group.name}
      </span>
    ),
    children: endpoints
      .filter((e) => e.group === group._id)
      .map((endpoint) => ({
        key: endpoint._id,
        title: (
          <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <ApiMethodBadge method={endpoint.method as any} />
            <span>{endpoint.name}</span>
          </span>
        ),
        isLeaf: true,
      })),
  }));

  const selectedEndpoint = endpoints.find((e) => e._id === selectedEndpointId);

  return (
    <div style={{ height: '100%' }}>
      <Typography.Title level={4} style={{ marginBottom: 16 }}>
        <Space>
          {currentProject?.name || 'Project'}
          <Button
            icon={<BugOutlined />}
            type="default"
            onClick={() => navigate(`/project/${projectId}/debug`)}
          >
            Debug
          </Button>
          <Button
            icon={<EnvironmentOutlined />}
            type="default"
            onClick={() => navigate(`/projects/${projectId}/environments`)}
          >
            Environments
          </Button>
        </Space>
      </Typography.Title>

      <Row gutter={16} style={{ height: 'calc(100vh - 140px)' }}>
        {/* Left: API Tree */}
        <Col span={6}>
          <Card
            title="APIs"
            size="small"
            style={{ height: '100%', overflow: 'auto' }}
            extra={
              <Button type="text" size="small" icon={<PlusOutlined />}>
                Add
              </Button>
            }
          >
            {treeData.length > 0 ? (
              <Tree
                treeData={treeData}
                selectedKeys={selectedEndpointId ? [selectedEndpointId] : []}
                onSelect={(keys) => {
                  const key = keys[0] as string;
                  if (key) selectEndpoint(key);
                }}
                blockNode
              />
            ) : (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description="No APIs yet"
              />
            )}
          </Card>
        </Col>

        {/* Right: Endpoint Detail */}
        <Col span={18}>
          <Card style={{ height: '100%', overflow: 'auto' }} size="small">
            {selectedEndpoint ? (
              <div>
                <Typography.Title level={5}>
                  <ApiMethodBadge method={selectedEndpoint.method as any} />
                  <span style={{ marginLeft: 8 }}>{selectedEndpoint.path}</span>
                </Typography.Title>
                <Typography.Text type="secondary">
                  {selectedEndpoint.description || 'No description'}
                </Typography.Text>
              </div>
            ) : (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description="Select an API endpoint from the tree"
              />
            )}
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default ProjectPage;
