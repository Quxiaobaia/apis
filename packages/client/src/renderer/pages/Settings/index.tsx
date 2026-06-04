/**
 * Settings page
 */
import React, { useEffect, useState, useCallback } from 'react';
import {
  Card, Typography, Form, Input, Select, Button, Divider, message,
  Table, Space, Popconfirm, Modal,
} from 'antd';
import {
  PlusOutlined, DeleteOutlined, EditOutlined, EyeInvisibleOutlined,
} from '@ant-design/icons';
import { Tooltip } from 'antd';
import { useAuthStore } from '../../stores/auth';
import {
  useGlobalVariableStore,
  type GlobalVariable,
} from '../../stores/global-variable';
import { useThemeStore } from '../../stores/theme';
import request from '../../services/request';
import type { ColumnsType } from 'antd/es/table';

const SettingsPage: React.FC = () => {
  const { user } = useAuthStore();
  const { globalVariables, setGlobalVariables, addGlobalVariable, updateGlobalVariable, removeGlobalVariable } =
    useGlobalVariableStore();
  const { mode: themeMode, setMode } = useThemeStore();
  const [modalVisible, setModalVisible] = useState(false);
  const [editingVariable, setEditingVariable] = useState<GlobalVariable | null>(null);
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);

  // 加载全局变量
  const loadGlobalVariables = useCallback(async () => {
    try {
      const { data } = await request.get('/api/globals');
      if (data?.data?.items) {
        setGlobalVariables(data.data.items);
      }
    } catch {
      // ignore
    }
  }, [setGlobalVariables]);

  useEffect(() => {
    loadGlobalVariables();
  }, [loadGlobalVariables]);

  // 打开编辑弹窗
  const openEdit = (variable?: GlobalVariable) => {
    setEditingVariable(variable || null);
    form.resetFields();
    if (variable) {
      form.setFieldsValue({
        key: variable.key,
        value: variable.value,
        description: variable.description,
        isSecret: variable.isSecret,
      });
    } else {
      form.setFieldsValue({ key: '', value: '', description: '', isSecret: false });
    }
    setModalVisible(true);
  };

  // 保存全局变量
  const handleSave = async () => {
    try {
      const values = await form.validateFields();
      setLoading(true);

      if (editingVariable) {
        const res = await request.patch(`/api/globals/${editingVariable._id}`, values);
        updateGlobalVariable(editingVariable._id, res.data.data);
        message.success('Global variable updated');
      } else {
        const res = await request.post('/api/globals', values);
        addGlobalVariable(res.data.data);
        message.success('Global variable created');
      }

      setModalVisible(false);
    } catch (err: any) {
      if (err?.message) message.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  // 删除全局变量
  const handleDelete = async (id: string) => {
    try {
      await request.delete(`/api/globals/${id}`);
      removeGlobalVariable(id);
      message.success('Global variable deleted');
    } catch {
      message.error('Failed to delete');
    }
  };

  const columns: ColumnsType<GlobalVariable> = [
    {
      title: 'Key',
      dataIndex: 'key',
      key: 'key',
      width: 200,
      render: (key: string, record) => (
        <Space>
          <Typography.Text code>{key}</Typography.Text>
          {record.isSecret && (
            <Tooltip title="Secret variable (hidden)">
              <EyeInvisibleOutlined style={{ color: '#999' }} />
            </Tooltip>
          )}
        </Space>
      ),
    },
    {
      title: 'Value',
      dataIndex: 'value',
      key: 'value',
      render: (value: string, record) =>
        record.isSecret ? (
          <Typography.Text type="secondary">***</Typography.Text>
        ) : (
          <Typography.Text>{value}</Typography.Text>
        ),
    },
    {
      title: 'Description',
      dataIndex: 'description',
      key: 'description',
    },
    {
      title: 'Actions',
      key: 'actions',
      width: 120,
      render: (_, record) => (
        <Space>
          <Button
            type="text"
            size="small"
            icon={<EditOutlined />}
            onClick={() => openEdit(record)}
          />
          <Popconfirm
            title="Delete this global variable?"
            onConfirm={() => handleDelete(record._id)}
          >
            <Button type="text" size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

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

      <Card title="Appearance" style={{ marginBottom: 16 }}>
        <Form layout="vertical">
          <Form.Item label="Theme">
            <Select
              value={themeMode}
              onChange={(v) => setMode(v)}
              options={[
                { value: 'system', label: 'System' },
                { value: 'light', label: 'Light' },
                { value: 'dark', label: 'Dark' },
              ]}
            />
          </Form.Item>
          <Form.Item label="Language">
            <Select
              options={[
                { value: 'zh-CN', label: '简体中文' },
                { value: 'en-US', label: 'English' },
              ]}
            />
          </Form.Item>
        </Form>
      </Card>

      {/* Global Variables */}
      <Card
        title="Global Variables"
        extra={
          <Button type="primary" size="small" icon={<PlusOutlined />} onClick={() => openEdit()}>
            Add Variable
          </Button>
        }
      >
        <Typography.Text type="secondary" style={{ display: 'block', marginBottom: 12 }}>
          Global variables are available across all projects. Use {'{{variableName}}'} syntax in URLs, headers, and body.
        </Typography.Text>
        <Table
          dataSource={globalVariables.map((v) => ({ ...v, _key: v._id }))}
          columns={columns}
          rowKey="_key"
          size="small"
          pagination={false}
          locale={{ emptyText: 'No global variables yet' }}
        />
      </Card>

      {/* Add/Edit Modal */}
      <Modal
        title={editingVariable ? 'Edit Global Variable' : 'Add Global Variable'}
        open={modalVisible}
        onOk={handleSave}
        onCancel={() => setModalVisible(false)}
        confirmLoading={loading}
        destroyOnClose
      >
        <Form form={form} layout="vertical">
          <Form.Item
            label="Key"
            name="key"
            rules={[{ required: true, message: 'Please enter variable key' }]}
          >
            <Input placeholder="e.g., apiKey, token, baseUrl" />
          </Form.Item>
          <Form.Item
            label="Value"
            name="value"
            rules={[{ required: true, message: 'Please enter variable value' }]}
          >
            <Input.TextArea rows={2} placeholder="Variable value" />
          </Form.Item>
          <Form.Item label="Description" name="description">
            <Input placeholder="Optional description" />
          </Form.Item>
          <Form.Item label="Secret" name="isSecret" valuePropName="checked">
            <Select
              options={[
                { value: false, label: 'No (visible)' },
                { value: true, label: 'Yes (hidden)' },
              ]}
            />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default SettingsPage;
