/**
 * Settings page
 */
import React from 'react';
import { Card, Typography, Form, Input, Select, Button, Divider, message } from 'antd';
import { useAuthStore } from '../../stores/auth';

const SettingsPage: React.FC = () => {
  const { user } = useAuthStore();

  return (
    <div>
      <Typography.Title level={4} style={{ marginBottom: 24 }}>
        Settings
      </Typography.Title>

      <Card title="Profile" style={{ marginBottom: 16 }}>
        <Form layout="vertical" initialValues={{ username: user?.username, email: user?.email }}>
          <Form.Item label="Username" name="username">
            <Input />
          </Form.Item>
          <Form.Item label="Email" name="email">
            <Input disabled />
          </Form.Item>
          <Form.Item>
            <Button type="primary">Save</Button>
          </Form.Item>
        </Form>
      </Card>

      <Card title="Appearance">
        <Form layout="vertical">
          <Form.Item label="Theme" name="theme">
            <Select
              options={[
                { value: 'system', label: 'System' },
                { value: 'light', label: 'Light' },
                { value: 'dark', label: 'Dark' },
              ]}
            />
          </Form.Item>
          <Form.Item label="Language" name="language">
            <Select
              options={[
                { value: 'zh-CN', label: '简体中文' },
                { value: 'en-US', label: 'English' },
              ]}
            />
          </Form.Item>
        </Form>
      </Card>
    </div>
  );
};

export default SettingsPage;
