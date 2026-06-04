/**
 * DataModel - Data Model management page (数据模型)
 * Left: Model tree (schema groups)
 * Right: JSON Schema table editor
 */
import React, { useEffect, useState } from 'react';
import {
  Row, Col, Tree, Button, Input, Select, Table, Space,
  Typography, Modal, Form, message, Empty, Tooltip,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  PlusOutlined, DeleteOutlined, FolderOutlined, DatabaseOutlined,
} from '@ant-design/icons';
import { useParams } from 'react-router-dom';
import MonacoEditor from '@monaco-editor/react';
import { schemaApi } from '../../services/schema';
import { groupApi } from '../../services/group';
import type { ISchema } from '@apis/shared';

const { Option } = Select;

interface SchemaField {
  key: string;
  name: string;
  type: string;
  mockValue: string;
  description: string;
  required: boolean;
}

const SCHEMA_TYPES = ['string', 'number', 'integer', 'boolean', 'array', 'object'];

const DataModelPage: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>();

  // Data
  const [schemas, setSchemas] = useState<ISchema[]>([]);
  const [groups, setGroups] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  // Selection
  const [selectedSchemaId, setSelectedSchemaId] = useState<string | null>(null);
  const selectedSchema = schemas.find(s => s._id === selectedSchemaId);

  // Schema editing
  const [schemaName, setSchemaName] = useState('');
  const [schemaDesc, setSchemaDesc] = useState('');
  const [fields, setFields] = useState<SchemaField[]>([]);

  // Group modal
  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [groupForm] = Form.useForm();

  // Schema modal
  const [schemaModalOpen, setSchemaModalOpen] = useState(false);
  const [schemaForm] = Form.useForm();

  // Load data
  useEffect(() => {
    if (projectId) loadData();
  }, [projectId]);

  const loadData = async () => {
    if (!projectId) return;
    setLoading(true);
    try {
      const [schRes, grpRes] = await Promise.all([
        schemaApi.listByProject(projectId),
        groupApi.listByProject(projectId),
      ]);
      setSchemas(schRes.data as any);
      setGroups(grpRes.data as any);
    } catch { /* silent */ }
    finally { setLoading(false); }
  };

  // Populate editor when selecting schema
  useEffect(() => {
    if (!selectedSchema) { resetEditor(); return; }
    setSchemaName(selectedSchema.name);
    setSchemaDesc((selectedSchema as any).description || '');

    const def = selectedSchema.definition as any;
    if (def && def.properties) {
      const rows: SchemaField[] = Object.entries(def.properties).map(([name, prop]: [string, any]) => ({
        key: name,
        name,
        type: prop.type || 'string',
        mockValue: prop.mock?.mock || prop.example || '',
        description: prop.description || '',
        required: (def.required || []).includes(name),
      }));
      setFields(rows);
    } else {
      setFields([]);
    }
  }, [selectedSchema]);

  const resetEditor = () => {
    setSchemaName('');
    setSchemaDesc('');
    setFields([]);
  };

  // Generate JSON Schema from fields
  const generateSchema = (): Record<string, unknown> => {
    const properties: Record<string, unknown> = {};
    const required: string[] = [];

    for (const field of fields) {
      if (!field.name) continue;
      properties[field.name] = {
        type: field.type,
        ...(field.description ? { description: field.description } : {}),
        ...(field.mockValue ? { mock: { mock: field.mockValue }, example: field.mockValue } : {}),
      };
      if (field.required) required.push(field.name);
    }

    return {
      type: 'object',
      title: schemaName,
      ...(schemaDesc ? { description: schemaDesc } : {}),
      properties,
      ...(required.length > 0 ? { required } : {}),
    };
  };

  // Save schema
  const handleSaveSchema = async () => {
    if (!selectedSchemaId) return;
    try {
      await schemaApi.update(selectedSchemaId, {
        name: schemaName,
        definition: generateSchema(),
      });
      message.success('模型已保存');
      loadData();
    } catch (err: any) {
      message.error(err?.response?.data?.message || '保存失败');
    }
  };

  // Create schema
  const handleCreateSchema = async () => {
    const values = await schemaForm.validateFields();
    try {
      await schemaApi.create({
        ...values,
        project: projectId!,
        definition: { type: 'object', properties: {} },
      });
      message.success('模型已创建');
      setSchemaModalOpen(false);
      loadData();
    } catch (err: any) {
      message.error(err?.response?.data?.message || '创建失败');
    }
  };

  // Delete schema
  const handleDeleteSchema = async (id: string) => {
    try {
      await schemaApi.delete(id);
      if (selectedSchemaId === id) setSelectedSchemaId(null);
      message.success('模型已删除');
      loadData();
    } catch (err: any) {
      message.error(err?.response?.data?.message || '删除失败');
    }
  };

  // Create group
  const handleCreateGroup = async () => {
    const values = await groupForm.validateFields();
    try {
      await groupApi.create({ ...values, project: projectId! });
      message.success('分组已创建');
      setGroupModalOpen(false);
      loadData();
    } catch (err: any) {
      message.error(err?.response?.data?.message || '创建失败');
    }
  };

  // ─── Tree Data ───────────────────────────
  const treeData = [
    {
      key: 'ungrouped',
      title: (
        <span style={{ fontWeight: 500, fontSize: 13 }}>
          <DatabaseOutlined style={{ marginRight: 4, color: '#1677ff' }} />
          未分组
        </span>
      ),
      children: schemas
        .filter(s => !s.group || !groups.find(g => g._id === s.group))
        .map(s => ({
          key: 'sch:' + s._id,
          title: (
            <span style={{ fontSize: 12 }}>
              <DatabaseOutlined style={{ marginRight: 4, color: '#1677ff' }} />
              {s.name}
            </span>
          ),
          isLeaf: true,
        })),
    },
    ...groups.map(g => ({
      key: 'grp:' + g._id,
      title: (
        <span style={{ fontWeight: 500, fontSize: 13 }}>
          <FolderOutlined style={{ marginRight: 4, color: '#faad14' }} />
          {g.name}
        </span>
      ),
      children: schemas
        .filter(s => s.group === g._id)
        .map(s => ({
          key: 'sch:' + s._id,
          title: (
            <span style={{ fontSize: 12 }}>
              <DatabaseOutlined style={{ marginRight: 4, color: '#1677ff' }} />
              {s.name}
            </span>
          ),
          isLeaf: true,
        })),
    })),
  ];

  // ─── Field Table Columns ─────────────────
  const fieldColumns: ColumnsType<SchemaField> = [
    {
      title: '字段名', dataIndex: 'name', width: 160,
      render: (_: any, record: SchemaField, index: number) => (
        <Input size="small" bordered={false} value={record.name} placeholder="fieldName"
          onChange={e => {
            setFields(prev => prev.map((f, i) => i === index ? { ...f, name: e.target.value } : f));
          }} />
      ),
    },
    {
      title: '类型', dataIndex: 'type', width: 120,
      render: (_: any, record: SchemaField, index: number) => (
        <Select size="small" bordered={false} value={record.type}
          onChange={v => setFields(prev => prev.map((f, i) => i === index ? { ...f, type: v } : f))}
          style={{ width: 100 }}>
          {SCHEMA_TYPES.map(t => <Option key={t} value={t}>{t}</Option>)}
        </Select>
      ),
    },
    {
      title: 'Mock', dataIndex: 'mockValue', width: 150,
      render: (_: any, record: SchemaField, index: number) => (
        <Input size="small" bordered={false} value={record.mockValue} placeholder="@name, value..."
          onChange={e => {
            setFields(prev => prev.map((f, i) => i === index ? { ...f, mockValue: e.target.value } : f));
          }} />
      ),
    },
    {
      title: '必填', width: 60,
      render: (_: any, record: SchemaField, index: number) => (
        <input type="checkbox" checked={record.required}
          onChange={e => {
            setFields(prev => prev.map((f, i) => i === index ? { ...f, required: e.target.checked } : f));
          }} />
      ),
    },
    {
      title: '描述', dataIndex: 'description',
      render: (_: any, record: SchemaField, index: number) => (
        <Input size="small" bordered={false} value={record.description} placeholder="字段描述"
          onChange={e => {
            setFields(prev => prev.map((f, i) => i === index ? { ...f, description: e.target.value } : f));
          }} />
      ),
    },
    {
      title: '', width: 40,
      render: (_: any, record: SchemaField, index: number) => (
        <Button type="text" size="small" danger icon={<DeleteOutlined />}
          onClick={() => setFields(prev => prev.filter((_, i) => i !== index))} />
      ),
    },
  ];

  // ─── Render ──────────────────────────────
  return (
    <div style={{ height: 'calc(100vh - 140px)', display: 'flex', background: '#fff' }}>
      {/* Left: Model Tree */}
      <div style={{
        width: 240, borderRight: '1px solid #f0f0f0',
        display: 'flex', flexDirection: 'column', flexShrink: 0,
      }}>
        <div style={{
          padding: '8px 12px', borderBottom: '1px solid #f0f0f0',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        }}>
          <Typography.Text strong style={{ fontSize: 13 }}>数据模型</Typography.Text>
          <Space size={4}>
            <Tooltip title="新建模型">
              <Button type="text" size="small" icon={<PlusOutlined />}
                onClick={() => { schemaForm.resetFields(); setSchemaModalOpen(true); }} />
            </Tooltip>
            <Tooltip title="新建分组">
              <Button type="text" size="small" icon={<FolderOutlined />}
                onClick={() => { groupForm.resetFields(); setGroupModalOpen(true); }} />
            </Tooltip>
          </Space>
        </div>
        <div style={{ flex: 1, overflow: 'auto', padding: '4px 0' }}>
          {schemas.length > 0 || groups.length > 0 ? (
            <Tree
              treeData={treeData}
              selectedKeys={selectedSchemaId ? ['sch:' + selectedSchemaId] : []}
              onSelect={(keys) => {
                const key = keys[0] as string;
                if (key?.startsWith('sch:')) {
                  setSelectedSchemaId(key.replace('sch:', ''));
                }
              }}
              blockNode
            />
          ) : (
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无数据模型"
              style={{ marginTop: 40 }}>
              <Button type="primary" size="small" icon={<PlusOutlined />}
                onClick={() => { schemaForm.resetFields(); setSchemaModalOpen(true); }}>
                新建模型
              </Button>
            </Empty>
          )}
        </div>
      </div>

      {/* Right: Schema Editor */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {selectedSchema ? (
          <>
            {/* Header */}
            <div style={{
              padding: '12px 16px', borderBottom: '1px solid #f0f0f0',
              display: 'flex', alignItems: 'center', gap: 12,
            }}>
              <Input
                value={schemaName}
                onChange={e => setSchemaName(e.target.value)}
                placeholder="Schema 名称"
                style={{ width: 200, fontWeight: 500 }}
                bordered={false}
              />
              <span style={{ color: '#999', fontSize: 12 }}>
                {(selectedSchema as any).version ? `v${(selectedSchema as any).version}` : ''}
              </span>
              <span style={{ flex: 1 }} />
              <Button icon={<PlusOutlined />} size="small"
                onClick={() => setFields(prev => [...prev, { key: '', name: '', type: 'string', mockValue: '', description: '', required: false }])}>
                添加字段
              </Button>
              <Button type="primary" size="small" onClick={handleSaveSchema}>保存</Button>
              <Button danger size="small" onClick={() => handleDeleteSchema(selectedSchemaId!)} icon={<DeleteOutlined />} />
            </div>

            {/* Fields Table */}
            <div style={{ flex: 1, overflow: 'auto', padding: '16px' }}>
              <Table
                size="small"
                columns={fieldColumns}
                dataSource={fields.map((f, i) => ({ ...f, _idx: i }))}
                rowKey="_idx"
                pagination={false}
                locale={{ emptyText: '暂无字段，点击"添加字段"开始' }}
              />

              {/* JSON Schema Preview */}
              <div style={{ marginTop: 24 }}>
                <Typography.Text strong>JSON Schema 预览</Typography.Text>
                <div style={{
                  marginTop: 8, border: '1px solid #d9d9d9',
                  borderRadius: 4, overflow: 'hidden',
                }}>
                  <MonacoEditor
                    height={250}
                    language="json"
                    value={JSON.stringify(generateSchema(), null, 2)}
                    options={{
                      readOnly: true, minimap: { enabled: false },
                      lineNumbers: 'on', scrollBeyondLastLine: false,
                    }}
                  />
                </div>
              </div>
            </div>
          </>
        ) : (
          <Empty description="请选择一个数据模型" style={{ marginTop: 80 }} />
        )}
      </div>

      {/* Group Modal */}
      <Modal
        title="新建分组"
        open={groupModalOpen}
        onOk={handleCreateGroup}
        onCancel={() => setGroupModalOpen(false)}
        okText="创建"
        cancelText="取消"
      >
        <Form form={groupForm} layout="vertical">
          <Form.Item name="name" label="分组名称" rules={[{ required: true }]}>
            <Input placeholder="例如：用户系统" />
          </Form.Item>
          <Form.Item name="description" label="描述">
            <Input.TextArea rows={2} />
          </Form.Item>
        </Form>
      </Modal>

      {/* Schema Modal */}
      <Modal
        title="新建数据模型"
        open={schemaModalOpen}
        onOk={handleCreateSchema}
        onCancel={() => setSchemaModalOpen(false)}
        okText="创建"
        cancelText="取消"
      >
        <Form form={schemaForm} layout="vertical">
          <Form.Item name="name" label="模型名称" rules={[{ required: true }]}>
            <Input placeholder="例如：User" />
          </Form.Item>
          <Form.Item name="group" label="所属分组">
            <Select allowClear placeholder="选择分组（可选）">
              {groups.map(g => (
                <Option key={g._id} value={g._id}>{g.name}</Option>
              ))}
            </Select>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default DataModelPage;
