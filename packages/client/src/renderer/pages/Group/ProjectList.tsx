/**
 * ProjectList - Project cards grid under a group
 */
import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Card, Row, Col, Button, Empty, Spin } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { useProjectStore } from '../../stores/project';
import { usePermission } from '../../hooks/usePermission';
import { useAuthStore } from '../../stores/auth';
import { PROJECT_COLOR } from '../../types/constants';

const ProjectList: React.FC = () => {
  const navigate = useNavigate();
  const { groupId } = useParams<{ groupId: string }>();
  const { projectList, tableLoading, fetchProjectList } = useProjectStore();
  const user = useAuthStore((s) => s.user);
  const { canEdit } = usePermission(user?.role || '', '');

  useEffect(() => {
    if (groupId) {
      fetchProjectList(Number(groupId));
    }
  }, [groupId, fetchProjectList]);

  if (tableLoading) {
    return (
      <div style={{ textAlign: 'center', padding: 60 }}>
        <Spin size="large" />
      </div>
    );
  }

  return (
    <div style={{ padding: 24 }}>
      {canEdit && (
        <div style={{ marginBottom: 16 }}>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => navigate('/add-project')}
          >
            新建项目
          </Button>
        </div>
      )}

      {projectList.length === 0 ? (
        <Empty description="暂无项目" style={{ paddingTop: 60 }} />
      ) : (
        <Row gutter={[16, 16]}>
          {projectList.map((project) => (
            <Col key={project._id} xs={24} sm={12} md={8} lg={6}>
              <Card
                hoverable
                onClick={() => navigate(`/project/${project._id}`)}
                style={{
                  borderTop: `3px solid ${PROJECT_COLOR[project.color] || '#2395f1'}`,
                }}
              >
                <Card.Meta
                  title={project.name}
                  description={project.desc || project.basepath}
                />
              </Card>
            </Col>
          ))}
        </Row>
      )}
    </div>
  );
};

export default ProjectList;
