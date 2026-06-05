/**
 * Follows page - List of followed projects
 */
import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, Row, Col, Button, Empty, Popconfirm, message } from 'antd';
import { StarFilled, DeleteOutlined } from '@ant-design/icons';
import { useFollowStore } from '../../stores/follow';
import { useAuthStore } from '../../stores/auth';
import { PROJECT_COLOR } from '../../types/constants';

const FollowsPage: React.FC = () => {
  const navigate = useNavigate();
  const { data, getFollowList, delFollow } = useFollowStore();
  const setBreadcrumb = useAuthStore((s) => s.setBreadcrumb);

  useEffect(() => {
    getFollowList();
    setBreadcrumb([{ name: '我的关注' }]);
  }, [getFollowList, setBreadcrumb]);

  const handleUnfollow = async (projectId: number) => {
    try {
      await delFollow(projectId);
      message.success('已取消关注');
    } catch {
      // handled
    }
  };

  return (
    <div style={{ padding: 24 }}>
      {data.length === 0 ? (
        <Empty description="暂无关注的项目" style={{ paddingTop: 60 }} />
      ) : (
        <Row gutter={[16, 16]}>
          {data.map((item) => (
            <Col key={item._id} xs={24} sm={12} md={8} lg={6}>
              <Card
                hoverable
                onClick={() => navigate(`/project/${item.projectid}`)}
                style={{
                  borderTop: `3px solid ${PROJECT_COLOR[item.color] || '#2395f1'}`,
                  position: 'relative',
                }}
                actions={[
                  <Popconfirm
                    key="unfollow"
                    title="确定取消关注？"
                    onConfirm={(e) => {
                      e?.stopPropagation();
                      handleUnfollow(item.projectid);
                    }}
                  >
                    <Button
                      type="link"
                      danger
                      icon={<DeleteOutlined />}
                      onClick={(e) => e.stopPropagation()}
                    >
                      取消关注
                    </Button>
                  </Popconfirm>,
                ]}
              >
                <Card.Meta
                  avatar={<StarFilled style={{ color: '#fca130' }} />}
                  title={item.projectname}
                />
              </Card>
            </Col>
          ))}
        </Row>
      )}
    </div>
  );
};

export default FollowsPage;
