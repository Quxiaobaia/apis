/**
 * TestSuite - YApi-style interface collection test page (自动化测试)
 * Left: Collection list
 * Right: Collection detail with cases + run
 */
import React, { useEffect, useState } from 'react';
import {
  Button, Card, Table, Modal, Form, Input, Select, Switch,
  Tag, Space, Popconfirm, message, Descriptions, Empty,
  Typography, Badge, Divider, Collapse,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  PlusOutlined, DeleteOutlined, EditOutlined,
  PlayCircleOutlined, ExperimentOutlined, ReloadOutlined,
  CheckCircleOutlined, CloseCircleOutlined, SettingOutlined,
} from '@ant-design/icons';
import { useParams } from 'react-router-dom';
import { collectionApi } from '../../services/test-suite';
import type { ICollection, ITestCase } from '../../services/test-suite';

const { Panel } = Collapse;

const COLLECTION_COLUMNS: ColumnsType<ITestCase> = [
  {
    title: '用例名称', dataIndex: 'casename', key: 'casename', width: 200,
    render: (text: string) => (
      <Space>
        <ExperimentOutlined style={{ color: '#1677ff' }} />
        <Typography.Text>{text}</Typography.Text>
      </Space>
    ),
  },
  {
    title: '状态', dataIndex: 'testStatus', key: 'testStatus', width: 80,
    render: (status: string) => {
      const m: Record<string, { color: string; text: string }> = {
        ok: { color: 'success', text: '通过' },
        invalid: { color: 'warning', text: '无效' },
        error: { color: 'error', text: '错误' },
      };
      const info = m[status];
      return info ? <Tag color={info.color}>{info.text}</Tag> : <Tag>未测</Tag>;
    },
  },
  {
    title: '脚本', dataIndex: 'enableScript', key: 'script', width: 60,
    render: (v: boolean) => v ? <Tag color="blue">启用</Tag> : <Tag>关闭</Tag>,
  },
  {
    title: '更新时间', dataIndex: 'updatedAt', key: 'time', width: 130,
    render: (d: string) => d ? new Date(d).toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }) : '-',
  },
];

export default function TestSuitePage() {
  const { projectId } = useParams<{ projectId: string }>();

  // Collections
  const [cols, setCols] = useState<ICollection[]>([]);
  const [loading, setLoading] = useState(false);

  // Selection
  const [selectedColId, setSelectedColId] = useState<string | null>(null);
  const [selectedCol, setSelectedCol] = useState<ICollection | null>(null);
  const [colLoading, setColLoading] = useState(false);

  // Modals
  const [colModalOpen, setColModalOpen] = useState(false);
  const [colForm] = Form.useForm();
  const [editingColId, setEditingColId] = useState<string | null>(null);

  const [settingsModalOpen, setSettingsModalOpen] = useState(false);

  // Run state
  const [running, setRunning] = useState(false);
  const [runResults, setRunResults] = useState<Array<Record<string, unknown>>>([]);

  useEffect(() => {
    if (projectId) loadCollections();
  }, [projectId]);

  const loadCollections = async () => {
    setLoading(true);
    try {
      const { data } = await collectionApi.list(projectId!);
      setCols(data.data || []);
    } catch { /* silent */ }
    finally { setLoading(false); }
  };

  const loadCollectionDetail = async (colId: string) => {
    setColLoading(true);
    setSelectedColId(colId);
    try {
      const { data } = await collectionApi.get(colId);
      setSelectedCol(data.data);
      setRunResults(data.data.lastRunResult?.results || []);
    } catch {
      setSelectedCol(null);
    } finally { setColLoading(false); }
  };

  // ─── Collection CRUD ─────────────────────
  const handleCreateCol = () => {
    setEditingColId(null);
    colForm.resetFields();
    colForm.setFieldsValue({ checkHttpCodeIs200: true });
    setColModalOpen(true);
  };

  const handleEditCol = (col: ICollection) => {
    setEditingColId(col._id!);
    colForm.setFieldsValue({
      name: col.name,
      desc: col.desc,
      checkHttpCodeIs200: col.checkHttpCodeIs200 ?? true,
    });
    setColModalOpen(true);
  };

  const handleColSave = async () => {
    const values = await colForm.validateFields();
    try {
      if (editingColId) {
        await collectionApi.update(editingColId, values);
        message.success('集合已更新');
      } else {
        await collectionApi.create({ ...values, projectId: projectId! });
        message.success('集合已创建');
      }
      setColModalOpen(false);
      loadCollections();
    } catch (err: any) {
      message.error(err?.response?.data?.error || '操作失败');
    }
  };

  const handleDeleteCol = async (colId: string) => {
    try {
      await collectionApi.delete(colId);
      if (selectedColId === colId) { setSelectedColId(null); setSelectedCol(null); }
      message.success('已删除');
      loadCollections();
    } catch (err: any) {
      message.error(err?.response?.data?.error || '删除失败');
    }
  };

  // ─── Settings Save ───────────────────────
  const handleSaveSettings = async () => {
    if (!selectedCol) return;
    try {
      await collectionApi.update(selectedCol._id!, {
        checkHttpCodeIs200: selectedCol.checkHttpCodeIs200,
        checkResponseField: selectedCol.checkResponseField,
        checkScript: selectedCol.checkScript,
      });
      message.success('设置已保存');
      setSettingsModalOpen(false);
    } catch (err: any) {
      message.error(err?.response?.data?.error || '保存失败');
    }
  };

  // ─── Run ─────────────────────────────────
  const handleRunAll = async () => {
    if (!selectedColId) return;
    setRunning(true);
    setRunResults([]);
    try {
      const { data } = await collectionApi.run(selectedColId);
      setRunResults(data.data.results || []);
      message.success(
        `测试完成: ${data.data.passed}/${data.data.total} 通过 (${data.data.duration}ms)`
      );
      // Reload to get updated lastRunResult
      loadCollectionDetail(selectedColId);
    } catch (err: any) {
      message.error(err?.response?.data?.error || '执行失败');
    } finally { setRunning(false); }
  };

  // ─── Render ──────────────────────────────
  return (
    <div style={{ height: 'calc(100vh - 140px)', display: 'flex', background: '#fff' }}>
      {/* Left: Collection List */}
      <div style={{
        width: 260, borderRight: '1px solid #f0f0f0',
        display: 'flex', flexDirection: 'column', flexShrink: 0,
      }}>
        <div style={{
          padding: '10px 14px', borderBottom: '1px solid #f0f0f0',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        }}>
          <Space>
            <ExperimentOutlined style={{ color: '#1677ff' }} />
            <Typography.Text strong style={{ fontSize: 13 }}>测试集合</Typography.Text>
          </Space>
          <Button type="text" size="small" icon={<PlusOutlined />} onClick={handleCreateCol} />
        </div>
        <div style={{ flex: 1, overflow: 'auto' }}>
          {cols.length === 0 ? (
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无测试集合"
              style={{ marginTop: 40 }}>
              <Button type="primary" size="small" icon={<PlusOutlined />}
                onClick={handleCreateCol}>新建集合</Button>
            </Empty>
          ) : (
            cols.map(col => (
              <div
                key={col._id}
                onClick={() => loadCollectionDetail(col._id!)}
                style={{
                  padding: '10px 14px', cursor: 'pointer',
                  borderBottom: '1px solid #f5f5f5',
                  background: selectedColId === col._id ? '#e6f4ff' : 'transparent',
                  borderLeft: selectedColId === col._id ? '3px solid #1677ff' : '3px solid transparent',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Typography.Text
                    strong={selectedColId === col._id}
                    style={{ fontSize: 13, color: selectedColId === col._id ? '#1677ff' : undefined }}
                  >
                    {col.name}
                  </Typography.Text>
                  <Space size={2} style={{ opacity: 0.5 }}>
                    <Button type="text" size="small" icon={<EditOutlined style={{ fontSize: 11 }} />}
                      onClick={e => { e.stopPropagation(); handleEditCol(col); }} />
                    <Popconfirm title="删除此集合？" onConfirm={e => { e?.stopPropagation(); handleDeleteCol(col._id!); }}>
                      <Button type="text" size="small" danger
                        icon={<DeleteOutlined style={{ fontSize: 11 }} />}
                        onClick={e => e.stopPropagation()} />
                    </Popconfirm>
                  </Space>
                </div>
                {col.desc && (
                  <Typography.Text type="secondary" style={{ fontSize: 11, display: 'block', marginTop: 2 }}>
                    {col.desc}
                  </Typography.Text>
                )}
                {col.lastRunResult && (
                  <div style={{ marginTop: 4 }}>
                    <Tag color={col.lastRunResult.failed === 0 ? 'success' : 'error'} style={{ fontSize: 10 }}>
                      {col.lastRunResult.passed}/{col.lastRunResult.total} 通过
                    </Tag>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Right: Collection Detail */}
      <div style={{ flex: 1, overflow: 'auto', padding: 16 }}>
        {selectedCol ? (
          <>
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div>
                <Typography.Title level={5} style={{ margin: 0 }}>
                  <ExperimentOutlined style={{ marginRight: 8 }} />
                  {selectedCol.name}
                </Typography.Title>
                {selectedCol.desc && (
                  <Typography.Text type="secondary" style={{ fontSize: 13 }}>{selectedCol.desc}</Typography.Text>
                )}
              </div>
              <Space>
                <Button icon={<SettingOutlined />} size="small"
                  onClick={() => setSettingsModalOpen(true)}>通用规则</Button>
                <Button type="primary" icon={<PlayCircleOutlined />}
                  loading={running} onClick={handleRunAll}
                  disabled={(selectedCol.cases || []).length === 0}>
                  开始测试
                </Button>
              </Space>
            </div>

            {/* Cases Table */}
            <Card size="small" title={`测试用例 (${(selectedCol.cases || []).length})`}
              extra={
                <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                  在接口管理页创建用例并关联到此集合
                </Typography.Text>
              }
            >
              <Table
                size="small"
                columns={COLLECTION_COLUMNS}
                dataSource={selectedCol.cases || []}
                rowKey="_id"
                loading={colLoading}
                pagination={false}
                locale={{ emptyText: '暂无测试用例，请在接口管理页创建用例' }}
              />
            </Card>

            {/* Run Results */}
            {runResults.length > 0 && (
              <Card size="small" title={`运行结果 (${runResults.filter(r => r.passed).length}/${runResults.length} 通过)`}
                style={{ marginTop: 16 }}>
                {runResults.map((r, i) => (
                  <div key={i}
                    style={{
                      padding: '8px 12px', marginBottom: 4, borderRadius: 4,
                      background: r.passed ? '#f6ffed' : '#fff2f0',
                      border: `1px solid ${r.passed ? '#b7eb8f' : '#ffccc7'}`,
                      display: 'flex', alignItems: 'center', gap: 8,
                    }}>
                    {r.passed
                      ? <CheckCircleOutlined style={{ color: '#52c41a' }} />
                      : <CloseCircleOutlined style={{ color: '#ff4d4f' }} />}
                    <Typography.Text style={{ fontSize: 13 }}>
                      {r.caseName as string}
                    </Typography.Text>
                    <Tag color={r.passed ? 'success' : 'error'}>
                      {r.passed ? 'PASS' : 'FAIL'}
                    </Tag>
                    {r.status !== undefined && (
                      <Tag>Status: {String(r.status)}</Tag>
                    )}
                    {r.error && (
                      <Typography.Text type="danger" style={{ fontSize: 12 }}>
                        {r.error as string}
                      </Typography.Text>
                    )}
                    {r.asserts && (
                      <Collapse ghost size="small" style={{ marginLeft: 'auto', maxWidth: 400 }}>
                        <Panel header="断言详情" key="asserts">
                          {(r.asserts as Array<Record<string, unknown>>).map((a, ai) => (
                            <div key={ai} style={{ fontSize: 12, marginBottom: 4 }}>
                              <Tag color={a.passed ? 'success' : 'error'}>{a.passed ? 'PASS' : 'FAIL'}</Tag>
                              <span>{a.description as string}</span>
                              {!a.passed && a.actual !== undefined && (
                                <Typography.Text type="secondary" style={{ marginLeft: 4 }}>
                                  (期望: {String(a.expected)}, 实际: {String(a.actual)})
                                </Typography.Text>
                              )}
                            </div>
                          ))}
                        </Panel>
                      </Collapse>
                    )}
                  </div>
                ))}
              </Card>
            )}
          </>
        ) : (
          <Empty description="选择一个测试集合查看详情" style={{ marginTop: 80 }} />
        )}
      </div>

      {/* Collection Create/Edit Modal */}
      <Modal
        title={editingColId ? '编辑测试集合' : '新建测试集合'}
        open={colModalOpen}
        onOk={handleColSave}
        onCancel={() => setColModalOpen(false)}
        okText="保存"
        cancelText="取消"
      >
        <Form form={colForm} layout="vertical">
          <Form.Item name="name" label="集合名称" rules={[{ required: true, message: '请输入名称' }]}>
            <Input placeholder="例如: 回归测试集" />
          </Form.Item>
          <Form.Item name="desc" label="描述">
            <Input.TextArea rows={2} placeholder="可选描述" />
          </Form.Item>
        </Form>
      </Modal>

      {/* Settings Modal */}
      <Modal
        title="通用规则配置"
        open={settingsModalOpen}
        onOk={handleSaveSettings}
        onCancel={() => setSettingsModalOpen(false)}
        okText="保存"
        cancelText="取消"
      >
        {selectedCol && (
          <Form layout="vertical">
            <Form.Item label="检查 HTTP Status Code = 200">
              <Switch
                checked={selectedCol.checkHttpCodeIs200}
                onChange={v => setSelectedCol(prev => prev ? { ...prev, checkHttpCodeIs200: v } : prev)}
              />
            </Form.Item>
            <Divider>Response Field 检查</Divider>
            <Form.Item label="启用 Response Field 检查">
              <Switch
                checked={selectedCol.checkResponseField?.enable || false}
                onChange={v => setSelectedCol(prev => prev ? {
                  ...prev,
                  checkResponseField: { ...prev.checkResponseField, enable: v, name: prev.checkResponseField?.name || 'code', value: prev.checkResponseField?.value || '0' },
                } : prev)}
              />
            </Form.Item>
            {selectedCol.checkResponseField?.enable && (
              <>
                <Form.Item label="字段名">
                  <Input
                    value={selectedCol.checkResponseField?.name || 'code'}
                    onChange={e => setSelectedCol(prev => prev ? {
                      ...prev,
                      checkResponseField: { ...prev.checkResponseField, name: e.target.value, enable: true, value: prev.checkResponseField?.value || '0' },
                    } : prev)}
                  />
                </Form.Item>
                <Form.Item label="期望值">
                  <Input
                    value={selectedCol.checkResponseField?.value || '0'}
                    onChange={e => setSelectedCol(prev => prev ? {
                      ...prev,
                      checkResponseField: { ...prev.checkResponseField, value: e.target.value, enable: true, name: prev.checkResponseField?.name || 'code' },
                    } : prev)}
                  />
                </Form.Item>
              </>
            )}
            <Divider>全局脚本</Divider>
            <Form.Item label="启用全局脚本">
              <Switch
                checked={selectedCol.checkScript?.enable || false}
                onChange={v => setSelectedCol(prev => prev ? {
                  ...prev,
                  checkScript: { ...prev.checkScript, enable: v, content: prev.checkScript?.content || '' },
                } : prev)}
              />
            </Form.Item>
            {selectedCol.checkScript?.enable && (
              <Form.Item label="脚本内容 (JavaScript)">
                <Input.TextArea
                  rows={6}
                  value={selectedCol.checkScript?.content || ''}
                  onChange={e => setSelectedCol(prev => prev ? {
                    ...prev,
                    checkScript: { ...prev.checkScript, content: e.target.value, enable: true },
                  } : prev)}
                  placeholder={`// 可访问: status, body, headers\nif (body.code !== 0) throw new Error('code != 0');`}
                />
              </Form.Item>
            )}
          </Form>
        )}
      </Modal>
    </div>
  );
}
