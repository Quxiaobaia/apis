/**
 * Environment Management Page
 * 环境列表管理（增删改）+ 变量编辑器 + 导入导出
 */
import React, { useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import {
  Card, Table, Button, Modal, Form, Input, Space, Typography, Tag, Badge,
  Popconfirm, Tooltip, message, Divider, Switch, Upload,
} from 'antd';
import {
  PlusOutlined, DeleteOutlined, EditOutlined, ExportOutlined, ImportOutlined,
  CheckCircleOutlined, EnvironmentOutlined, KeyOutlined, CopyOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { useRequest } from 'ahooks';
import request from '../../services/request';
import { useEnvironmentStore } from '../../stores/environment';

// ─── 类型 ───────────────────────────────────
interface VariableItem {
  key: string;
  value: string;
  description: string;
  isSecret: boolean;
  enabled: boolean;
}

interface EnvironmentItem {
  _id: string;
  name: string;
  baseUrl: string;
  variables: VariableItem[];
  project: string;
  sort: number;
}

// ─── 变量编辑器 ─────────────────────────────
const VariableEditor: React.FC<{
  variables: VariableItem[];
  onChange: (vars: VariableItem[]) => void;
}> = ({ variables, onChange }) => {
  const handleChange = (index: number, field: keyof VariableItem, value: any) => {
    const updated = [...variables];
    updated[index] = { ...updated[index], [field]: value };
    onChange(updated);
  };

  const handleAdd = () => {
    onChange([...variables, { key: '', value: '', description: '', isSecret: false, enabled: true }]);
  };

  const handleDelete = (index: number) => {
    onChange(variables.filter((_, i) => i !== index));
  };

  return (
    <div>
      <Typography.Text type="secondary" style={{ display: 'block', marginBottom: 8, fontSize: 12 }}>
        Use {'{{'}variableName{'}}'} in API URLs, headers, or body to reference these variables
      </Typography.Text>
      <Table
        dataSource={variables.map((v, i) => ({ ...v, _key: i }))}
        rowKey="_key"
        size="small"
        pagination={false}
        showHeader={false}
      >
        <Table.Column
          width={40}
          render={(_: any, __: any, index: number) => (
            <Switch
              size="small"
              checked={variables[index]?.enabled}
              onChange={(v) => handleChange(index, 'enabled', v)}
            />
          )}
        />
        <Table.Column
          title="Variable"
          dataIndex="key"
          render={(_: any, __: any, index: number) => (
            <Input
              size="small"
              variant="borderless"
              placeholder="Variable name"
              value={variables[index]?.key}
              onChange={(e) => handleChange(index, 'key', e.target.value)}
            />
          )}
        />
        <Table.Column
          title="Value"
          dataIndex="value"
          render={(_: any, __: any, index: number) => (
            <Input
              size="small"
              variant="borderless"
              placeholder="Value"
              type={variables[index]?.isSecret ? 'password' : 'text'}
              value={variables[index]?.value}
              onChange={(e) => handleChange(index, 'value', e.target.value)}
            />
          )}
        />
        <Table.Column
          title="Description"
          dataIndex="description"
          width={180}
          render={(_: any, __: any, index: number) => (
            <Input
              size="small"
              variant="borderless"
              placeholder="Description"
              value={variables[index]?.description}
              onChange={(e) => handleChange(index, 'description', e.target.value)}
            />
          )}
        />
        <Table.Column
          width={80}
          render={(_: any, __: any, index: number) => (
            <Space size={0}>
              <Tooltip title="Toggle secret">
                <Button
                  type="text"
                  size="small"
                  icon={<KeyOutlined style={{ color: variables[index]?.isSecret ? '#1677ff' : '#d9d9d9' }} />}
                  onClick={() => handleChange(index, 'isSecret', !variables[index]?.isSecret)}
                />
              </Tooltip>
              <Button
                type="text"
                size="small"
                danger
                icon={<DeleteOutlined />}
                onClick={() => handleDelete(index)}
              />
            </Space>
          )}
        />
      </Table>
      <Button
        type="dashed"
        size="small"
        icon={<PlusOutlined />}
        block
        style={{ marginTop: 4 }}
        onClick={handleAdd}
      >
        Add Variable
      </Button>
    </div>
  );
};

// ─── 主页面 ─────────────────────────────────
const EnvironmentPage: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>();
  const {
    environments, setEnvironments, currentEnvironmentId, setCurrentEnvironment,
  } = useEnvironmentStore();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingEnv, setEditingEnv] = useState<EnvironmentItem | null>(null);
  const [form] = Form.useForm();
  const [envVariables, setEnvVariables] = useState<VariableItem[]>([]);

  // ─── Load Environments ─────────────────────
  const { data: envData, run: loadEnvs, loading } = useRequest(
    async () => {
      if (!projectId) return null;
      const { data } = await request.get(`/api/environments/project/${projectId}`);
      return data;
    },
    {
      refreshDeps: [projectId],
      onSuccess: (data) => {
        if (data) setEnvironments(data);
      },
    }
  );

  // ─── Open Modal for Create / Edit ──────────
  const handleAdd = () => {
    setEditingEnv(null);
    setEnvVariables([]);
    form.resetFields();
    setModalOpen(true);
  };

  const handleEdit = (env: EnvironmentItem) => {
    setEditingEnv(env);
    setEnvVariables(env.variables || []);
    form.setFieldsValue({ name: env.name, baseUrl: env.baseUrl });
    setModalOpen(true);
  };

  // ─── Save / Create ─────────────────────────
  const handleSave = async () => {
    try {
      const values = await form.validateFields();
      const payload = { ...values, variables: envVariables };

      if (editingEnv) {
        const { data } = await request.patch(`/api/environments/${editingEnv._id}`, payload);
        useEnvironmentStore.getState().updateEnvironment(editingEnv._id, data);
        message.success('Environment updated');
      } else {
        const { data } = await request.post('/api/environments', {
          ...payload,
          project: projectId,
        });
        useEnvironmentStore.getState().addEnvironment(data);
        message.success('Environment created');
      }
      setModalOpen(false);
    } catch {
      // form validation
    }
  };

  // ─── Delete ────────────────────────────────
  const handleDelete = async (envId: string) => {
    try {
      await request.delete(`/api/environments/${envId}`);
      useEnvironmentStore.getState().removeEnvironment(envId);
      message.success('Environment deleted');
    } catch {
      message.error('Failed to delete');
    }
  };

  // ─── Export ────────────────────────────────
  const handleExport = (env: EnvironmentItem) => {
    const data = {
      name: env.name,
      baseUrl: env.baseUrl,
      variables: env.variables.map((v) => ({
        key: v.key,
        value: v.isSecret ? '******' : v.value,
        description: v.description,
      })),
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `env-${env.name}.json`;
    a.click();
    URL.revokeObjectURL(url);
    message.success('Exported');
  };

  // ─── Columns ───────────────────────────────
  const columns: ColumnsType<EnvironmentItem> = [
    {
      title: 'Name',
      dataIndex: 'name',
      render: (name: string, record) => (
        <Space>
          <Badge
            status={record.name === 'production' ? 'error' : name === 'development' ? 'processing' : 'default'}
          />
          {name}
          {currentEnvironmentId === record._id && (
            <Tag color="blue" style={{ fontSize: 10 }}>
              <CheckCircleOutlined /> Current
            </Tag>
          )}
        </Space>
      ),
    },
    {
      title: 'Base URL',
      dataIndex: 'baseUrl',
      render: (url: string) => (
        url ? <Typography.Text code style={{ fontSize: 12 }}>{url}</Typography.Text> : '-'
      ),
    },
    {
      title: 'Variables',
      dataIndex: 'variables',
      render: (vars: VariableItem[]) => (
        <Space size={4} wrap>
          {(vars || []).filter((v) => v.key).map((v) => (
            <Tooltip key={v.key} title={v.isSecret ? '****' : v.value || ''}>
              <Tag style={{ fontSize: 11 }}>
                {v.isSecret ? <KeyOutlined /> : null} {v.key}
              </Tag>
            </Tooltip>
          ))}
        </Space>
      ),
    },
    {
      title: 'Actions',
      width: 200,
      render: (_: any, record) => (
        <Space>
          {currentEnvironmentId !== record._id ? (
            <Button
              type="link"
              size="small"
              onClick={() => setCurrentEnvironment(record._id)}
            >
              Activate
            </Button>
          ) : (
            <Tag color="blue">Active</Tag>
          )}
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => handleEdit(record)} />
          <Tooltip title="Export">
            <Button type="link" size="small" icon={<ExportOutlined />} onClick={() => handleExport(record)} />
          </Tooltip>
          <Popconfirm title="Delete this environment?" onConfirm={() => handleDelete(record._id)}>
            <Button type="link" size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <Typography.Title level={4} style={{ margin: 0 }}>
          <EnvironmentOutlined style={{ marginRight: 8 }} />
          Environments
        </Typography.Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
          Add Environment
        </Button>
      </div>

      <Card>
        <Table
          dataSource={environments || []}
          columns={columns}
          rowKey="_id"
          loading={loading}
          size="middle"
          pagination={false}
          locale={{ emptyText: 'No environments. Add one to get started.' }}
        />
      </Card>

      {/* Create / Edit Modal */}
      <Modal
        title={editingEnv ? 'Edit Environment' : 'New Environment'}
        open={modalOpen}
        onOk={handleSave}
        onCancel={() => setModalOpen(false)}
        width={640}
        destroyOnClose
      >
        <Form form={form} layout="vertical" style={{ marginTop: 16 }}>
          <Form.Item
            name="name"
            label="Environment Name"
            rules={[{ required: true, message: 'Name is required' }]}
          >
            <Input placeholder="e.g. Development, Staging, Production" />
          </Form.Item>
          <Form.Item name="baseUrl" label="Base URL">
            <Input placeholder="https://api.example.com" />
          </Form.Item>
        </Form>
        <Divider orientation="left" plain style={{ fontSize: 13 }}>
          Environment Variables
        </Divider>
        <VariableEditor variables={envVariables} onChange={setEnvVariables} />
      </Modal>
    </div>
  );
};

export default EnvironmentPage;
