/**
 * Team page - Team management
 */
import React from 'react';
import { Card, Typography } from 'antd';
import { TeamOutlined } from '@ant-design/icons';

const TeamPage: React.FC = () => {
  return (
    <div>
      <Typography.Title level={4}>
        <TeamOutlined style={{ marginRight: 8 }} />
        Team Management
      </Typography.Title>
      <Card>
        <Typography.Text type="secondary">
          Team management interface - Coming soon
        </Typography.Text>
      </Card>
    </div>
  );
};

export default TeamPage;
