/**
 * ProjectSettings - YApi-style project settings page
 * Sections: basic, env, tags, token, members, mock, scripts, danger
 */
import React, { useEffect, useState } from 'react';
import {
  Menu, Typography, Input, Button, Space, Form, message, Card,
  Table, Select, Tag, Popconfirm, Divider, Alert, Tabs, Empty,
} from 'antd';
import {
  DeleteOutlined, ExclamationCircleOutlined, PlusOutlined,
  SyncOutlined, CopyOutlined, MinusCircleOutlined,
} from '@ant-design/icons';
import { useParams, useNavigate } from 'react-router-dom';
import { projectApi } from '../../services/project';
import { useProjectStore } from '../../stores/project';
import { useAuthStore } from '../../stores/auth';
import MonacoEditor from '@monaco-editor/react';

type Section =
  | 'basic' | 'env' | 'tags' | 'token' | 'members'
  | 'mock' | 'scripts' | 'danger';

const ProjectSettingsPage: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const { currentProject, setCurrentProject } = useProjectStore();
  const { user } = useAuthStore();

  const [section, setSection] = useState<Section>('basic');
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(false);

  // Basic
  const [form] = Form.useForm();

  // Env
  const [envs, setEnvs] = useState<Array<{ name: string; domain: string; header: Array<{ name: string; value: string }>; global: Array<{ name: string; value: string }> }>>([]);
  const [activeEnv, setActiveEnv] = useState(0);

  // Tags
  const [tags, setTags] = useState<Array<{ name: string; desc: string }>>([]);

  // Token
  const [token, setToken] = useState('');
  const [tokenLoading, setTokenLoading] = useState(false);

  // Mock
  const [isMockOpen, setIsMockOpen] = useState(false);
  const [mockScript, setMockScript] = useState('');

  // Scripts
  const [preScript, setPreScript] = useState('');
  const [postScript, setPostScript] = useState('');

  useEffect(() => {
    if (currentProject) {
      form.setFieldsValue({
        name: currentProject.name,
        description: currentProject.description || '',
        basepath: (currentProject as any).basepath || '',
      });
      setEnvs((currentProject as any).env || []);
      setTags((currentProject as any).tag || []);
      setIsMockOpen((currentProject as any).isMockOpen || false);
      setMockScript((currentProject as any).projectMockScript || '');
      setPreScript((currentProject as any).preScript || '');
      setPostScript((currentProject as any).afterScript || '');
    }
  }, [currentProject]);

  // ─── Basic ───────────────────────────────
  const handleSaveBasic = async () => {
    const values = await form.validateFields();
    setSaving(true);
    try {
      const { data } = await projectApi.update(projectId!, values);
      setCurrentProject(data);
      message.success('保存成功');
    } catch (err: any) {
      message.error(err?.response?.data?.message || '保存失败');
    } finally { setSaving(false); }
  };

  // ─── Env ─────────────────────────────────
  const handleAddEnv = () => {
    setEnvs(prev => [...prev, { name: '新环境', domain: '', header: [], global: [] }]);
    setActiveEnv(envs.length);
  };

  const handleRemoveEnv = (idx: number) => {
    setEnvs(prev => prev.filter((_, i) => i !== idx));
    if (activeEnv >= idx && activeEnv > 0) setActiveEnv(activeEnv - 1);
  };

  const handleSaveEnv = async () => {
    setSaving(true);
    try {
      await projectApi.updateEnv(projectId!, envs);
      message.success('环境配置已保存');
    } catch (err: any) {
      message.error(err?.response?.data?.message || '保存失败');
    } finally { setSaving(false); }
  };

  // ─── Tags ────────────────────────────────
  const handleAddTag = () => {
    setTags(prev => [...prev, { name: '', desc: '' }]);
  };

  const handleSaveTag = async () => {
    setSaving(true);
    try {
      await projectApi.updateTag(projectId!, tags);
      message.success('标签已保存');
    } catch (err: any) {
      message.error(err?.response?.data?.message || '保存失败');
    } finally { setSaving(false); }
  };

  // ─── Token ───────────────────────────────
  const handleLoadToken = async () => {
    setTokenLoading(true);
    try {
      const { data } = await projectApi.getToken(projectId!);
      setToken(data.token || '');
    } catch { /* silent */ }
    finally { setTokenLoading(false); }
  };

  useEffect(() => { if (section === 'token') handleLoadToken(); }, [section]);

  const handleRefreshToken = async () => {
    setTokenLoading(true);
    try {
      const { data } = await projectApi.refreshToken(projectId!);
      setToken(data.token || '');
      message.success('Token 已刷新');
    } catch (err: any) {
      message.error(err?.response?.data?.message || '刷新失败');
    } finally { setTokenLoading(false); }
  };

  const handleCopyToken = async () => {
    await navigator.clipboard.writeText(token);
    message.success('已复制到剪贴板');
  };

  // ─── Mock ────────────────────────────────
  const handleSaveMock = async () => {
    setSaving(true);
    try {
      await projectApi.update(projectId!, {
        isMockOpen,
        projectMockScript: mockScript,
      });
      message.success('Mock 设置已保存');
    } catch (err: any) {
      message.error(err?.response?.data?.message || '保存失败');
    } finally { setSaving(false); }
  };

  // ─── Scripts ─────────────────────────────
  const handleSaveScripts = async () => {
    setSaving(true);
    try {
      await projectApi.update(projectId!, {
        preScript,
        afterScript: postScript,
      });
      message.success('脚本已保存');
    } catch (err: any) {
      message.error(err?.response?.data?.message || '保存失败');
    } finally { setSaving(false); }
  };

  // ─── Members ─────────────────────────────
  const members = currentProject?.permissions?.map(p => ({
    user: typeof p.user === 'object' ? (p.user as any)._id : p.user,
    email: typeof p.user === 'object' ? (p.user as any).email : p.user,
    role: p.role,
    key: typeof p.user === 'object' ? (p.user as any)._id : p.user,
  })) || [];

  const memberColumns = [
    { title: '用户', dataIndex: 'email', key: 'email', width: 200 },
    {
      title: '角色', dataIndex: 'role', key: 'role', width: 150,
      render: (role: string) => {
        const c: Record<string, string> = { owner: 'red', admin: 'orange', editor: 'blue', viewer: 'green' };
        const l: Record<string, string> = { owner: '所有者', admin: '管理员', editor: '编辑者', viewer: '查看者' };
        return <Tag color={c[role]}>{l[role]}</Tag>;
      },
    },
    {
      title: '操作', key: 'action', width: 100,
      render: (_: any, r: any) => r.role !== 'owner' ? (
        <Popconfirm title="移除成员？" onConfirm={async () => {
          try { await projectApi.removeMember(projectId!, r.user); message.success('已移除'); } catch (e: any) { message.error('失败'); }
        }}>
          <Button type="link" danger size="small" icon={<DeleteOutlined />}>移除</Button>
        </Popconfirm>
      ) : null,
    },
  ];

  // ─── Delete ──────────────────────────────
  const handleDeleteProject = async () => {
    try { await projectApi.delete(projectId!); message.success('已删除'); navigate('/dashboard'); }
    catch (e: any) { message.error('删除失败'); }
  };

  // ─── Menu ────────────────────────────────
  const menuItems = [
    { key: 'basic', label: '基本信息' },
    { key: 'env', label: '环境配置' },
    { key: 'tags', label: '标签管理' },
    { key: 'token', label: 'OpenAPI Token' },
    { key: 'members', label: '成员管理' },
    { key: 'mock', label: 'Mock 设置' },
    { key: 'scripts', label: '请求脚本' },
    { type: 'divider' as const },
    { key: 'danger', label: '危险区域', danger: true },
  ];

  const renderBasic = () => (
    <Card title="基本信息" style={{ maxWidth: 600 }}>
      <Form form={form} layout="vertical">
        <Form.Item name="name" label="项目名称" rules={[{ required: true }]}>
          <Input />
        </Form.Item>
        <Form.Item label="项目 ID">
          <Input value={projectId} disabled />
        </Form.Item>
        <Form.Item name="basepath" label="基础路径 (BasePath)">
          <Input placeholder="/api/v1" />
        </Form.Item>
        <Form.Item name="description" label="简介">
          <Input.TextArea rows={3} />
        </Form.Item>
        <Button type="primary" onClick={handleSaveBasic} loading={saving}>保存</Button>
      </Form>
    </Card>
  );

  const renderEnv = () => (
    <Card title="环境配置" extra={
      <Space>
        <Button icon={<PlusOutlined />} size="small" onClick={handleAddEnv}>新建环境</Button>
        <Button type="primary" size="small" onClick={handleSaveEnv} loading={saving}>保存</Button>
      </Space>
    } style={{ maxWidth: 700 }}>
      {envs.length === 0 ? (
        <Empty description="暂无环境配置" />
      ) : (
        <>
          <Tabs activeKey={String(activeEnv)} onChange={k => setActiveEnv(Number(k))} type="editable-card"
            onEdit={(key, action) => {
              if (action === 'remove') handleRemoveEnv(Number(key));
            }}
          >
            {envs.map((env, idx) => (
              <Tabs.TabPane tab={env.name} key={String(idx)}>
                <Form layout="vertical" size="small">
                  <Form.Item label="环境名称">
                    <Input value={env.name} onChange={e => {
                      setEnvs(prev => prev.map((e, i) => i === idx ? { ...e, name: e.target.value } : e));
                    }} />
                  </Form.Item>
                  <Form.Item label="域名 (Domain)">
                    <Input value={env.domain} placeholder="https://api.example.com" onChange={e => {
                      setEnvs(prev => prev.map((e, i) => i === idx ? { ...e, domain: e.target.value } : e));
                    }} />
                  </Form.Item>
                  <Divider>Headers</Divider>
                  {(env.header || []).map((h, hi) => (
                    <Space key={hi} style={{ display: 'flex', marginBottom: 8 }}>
                      <Input placeholder="Key" value={h.name} style={{ width: 180 }}
                        onChange={e => {
                          setEnvs(prev => prev.map((ee, i) => {
                            if (i !== idx) return ee;
                            const nh = [...(ee.header || [])];
                            nh[hi] = { ...nh[hi], name: e.target.value };
                            return { ...ee, header: nh };
                          }));
                        }} />
                      <Input placeholder="Value" value={h.value} style={{ width: 250 }}
                        onChange={e => {
                          setEnvs(prev => prev.map((ee, i) => {
                            if (i !== idx) return ee;
                            const nh = [...(ee.header || [])];
                            nh[hi] = { ...nh[hi], value: e.target.value };
                            return { ...ee, header: nh };
                          }));
                        }} />
                      <MinusCircleOutlined onClick={() => {
                        setEnvs(prev => prev.map((ee, i) => {
                          if (i !== idx) return ee;
                          return { ...ee, header: (ee.header || []).filter((_, ix) => ix !== hi) };
                        }));
                      }} />
                    </Space>
                  ))}
                  <Button type="dashed" size="small" icon={<PlusOutlined />} onClick={() => {
                    setEnvs(prev => prev.map((ee, i) => {
                      if (i !== idx) return ee;
                      return { ...ee, header: [...(ee.header || []), { name: '', value: '' }] };
                    }));
                  }}>添加 Header</Button>
                  <Divider>全局变量 (Global)</Divider>
                  {(env.global || []).map((g, gi) => (
                    <Space key={gi} style={{ display: 'flex', marginBottom: 8 }}>
                      <Input placeholder="变量名" value={g.name} style={{ width: 180 }}
                        onChange={e => {
                          setEnvs(prev => prev.map((ee, i) => {
                            if (i !== idx) return ee;
                            const ng = [...(ee.global || [])];
                            ng[gi] = { ...ng[gi], name: e.target.value };
                            return { ...ee, global: ng };
                          }));
                        }} />
                      <Input placeholder="值" value={g.value} style={{ width: 250 }}
                        onChange={e => {
                          setEnvs(prev => prev.map((ee, i) => {
                            if (i !== idx) return ee;
                            const ng = [...(ee.global || [])];
                            ng[gi] = { ...ng[gi], value: e.target.value };
                            return { ...ee, global: ng };
                          }));
                        }} />
                      <MinusCircleOutlined onClick={() => {
                        setEnvs(prev => prev.map((ee, i) => {
                          if (i !== idx) return ee;
                          return { ...ee, global: (ee.global || []).filter((_, ix) => ix !== gi) };
                        }));
                      }} />
                    </Space>
                  ))}
                  <Button type="dashed" size="small" icon={<PlusOutlined />} onClick={() => {
                    setEnvs(prev => prev.map((ee, i) => {
                      if (i !== idx) return ee;
                      return { ...ee, global: [...(ee.global || []), { name: '', value: '' }] };
                    }));
                  }}>添加全局变量</Button>
                </Form>
              </Tabs.TabPane>
            ))}
          </Tabs>
        </>
      )}
    </Card>
  );

  const renderTags = () => (
    <Card title="标签管理" extra={
      <Space>
        <Button icon={<PlusOutlined />} size="small" onClick={handleAddTag}>添加标签</Button>
        <Button type="primary" size="small" onClick={handleSaveTag} loading={saving}>保存</Button>
      </Space>
    } style={{ maxWidth: 600 }}>
      {tags.length === 0 ? (
        <Empty description="暂无标签" />
      ) : (
        tags.map((t, i) => (
          <Space key={i} style={{ display: 'flex', marginBottom: 8, width: '100%' }}>
            <Input placeholder="标签名" value={t.name} style={{ width: 180 }}
              onChange={e => {
                setTags(prev => prev.map((ta, ix) => ix === i ? { ...ta, name: e.target.value } : ta));
              }} />
            <Input placeholder="描述" value={t.desc} style={{ width: 300 }}
              onChange={e => {
                setTags(prev => prev.map((ta, ix) => ix === i ? { ...ta, desc: e.target.value } : ta));
              }} />
            <MinusCircleOutlined onClick={() => setTags(prev => prev.filter((_, ix) => ix !== i))} />
          </Space>
        ))
      )}
    </Card>
  );

  const renderToken = () => (
    <Card title="OpenAPI Token" style={{ maxWidth: 600 }}>
      <Space direction="vertical" style={{ width: '100%' }}>
        <Typography.Paragraph type="secondary">
          Token 用于通过 OpenAPI 自动同步接口数据。请妥善保管。
        </Typography.Paragraph>
        <Input.Password value={token} readOnly style={{ fontFamily: 'monospace' }}
          addonAfter={
            <Space size={0}>
              <Button type="text" size="small" icon={<CopyOutlined />} onClick={handleCopyToken} />
              <Button type="text" size="small" icon={<SyncOutlined />} onClick={handleRefreshToken} loading={tokenLoading} />
            </Space>
          }
        />
        <Button onClick={handleRefreshToken} loading={tokenLoading} icon={<SyncOutlined />}>刷新 Token</Button>
      </Space>
    </Card>
  );

  const renderMock = () => (
    <Card title="Mock 设置" style={{ maxWidth: 600 }}>
      <Form layout="vertical">
        <Form.Item label="启用 Mock">
          <Select value={isMockOpen ? 'on' : 'off'} onChange={v => setIsMockOpen(v === 'on')} style={{ width: 120 }}>
            <Select.Option value="on">开启</Select.Option>
            <Select.Option value="off">关闭</Select.Option>
          </Select>
        </Form.Item>
        <Form.Item label="Mock 脚本 (全局)">
          <div style={{ border: '1px solid #d9d9d9', borderRadius: 4, overflow: 'hidden' }}>
            <MonacoEditor
              height={250}
              language="javascript"
              value={mockScript}
              onChange={v => setMockScript(v || '')}
              options={{ minimap: { enabled: false }, scrollBeyondLastLine: false }}
            />
          </div>
        </Form.Item>
        <Button type="primary" onClick={handleSaveMock} loading={saving}>保存</Button>
      </Form>
    </Card>
  );

  const renderScripts = () => (
    <Card title="请求脚本" style={{ maxWidth: 700 }}>
      <Space direction="vertical" style={{ width: '100%' }} size="middle">
        <div>
          <Typography.Text strong>前置脚本 (Pre-request Script)</Typography.Text>
          <Typography.Paragraph type="secondary">在发送请求前执行，可修改请求参数。</Typography.Paragraph>
          <div style={{ border: '1px solid #d9d9d9', borderRadius: 4, overflow: 'hidden' }}>
            <MonacoEditor
              height={200}
              language="javascript"
              value={preScript}
              onChange={v => setPreScript(v || '')}
              options={{ minimap: { enabled: false }, scrollBeyondLastLine: false }}
            />
          </div>
        </div>
        <div>
          <Typography.Text strong>后置脚本 (Post-request Script)</Typography.Text>
          <Typography.Paragraph type="secondary">在收到响应后执行，可用于断言和数据提取。</Typography.Paragraph>
          <div style={{ border: '1px solid #d9d9d9', borderRadius: 4, overflow: 'hidden' }}>
            <MonacoEditor
              height={200}
              language="javascript"
              value={postScript}
              onChange={v => setPostScript(v || '')}
              options={{ minimap: { enabled: false }, scrollBeyondLastLine: false }}
            />
          </div>
        </div>
        <Button type="primary" onClick={handleSaveScripts} loading={saving}>保存脚本</Button>
      </Space>
    </Card>
  );

  const renderMembers = () => (
    <Card title="成员管理" style={{ maxWidth: 600 }}>
      <Table size="small" columns={memberColumns} dataSource={members}
        pagination={false} locale={{ emptyText: '暂无成员' }} />
    </Card>
  );

  const renderDanger = () => (
    <Card title="危险区域" style={{ maxWidth: 600 }}>
      <Alert type="error" showIcon message="删除项目"
        description="删除后不可恢复！所有接口、数据模型、测试用例、Mock 日志等数据将被永久删除。"
        style={{ marginBottom: 16 }} />
      <Popconfirm title="确认删除项目？" description="不可逆！" onConfirm={handleDeleteProject}
        okText="确认删除" cancelText="取消" okButtonProps={{ danger: true }}>
        <Button danger icon={<DeleteOutlined />}>删除项目</Button>
      </Popconfirm>
    </Card>
  );

  return (
    <div style={{ height: 'calc(100vh - 140px)', display: 'flex', background: '#fff' }}>
      <div style={{ width: 180, borderRight: '1px solid #f0f0f0', flexShrink: 0 }}>
        <div style={{ padding: '12px 16px', borderBottom: '1px solid #f0f0f0' }}>
          <Typography.Text strong>项目设置</Typography.Text>
        </div>
        <Menu mode="inline" selectedKeys={[section]} items={menuItems}
          onClick={({ key }) => setSection(key as Section)}
          style={{ borderRight: 'none' }} />
      </div>
      <div style={{ flex: 1, overflow: 'auto', padding: 24 }}>
        {section === 'basic' && renderBasic()}
        {section === 'env' && renderEnv()}
        {section === 'tags' && renderTags()}
        {section === 'token' && renderToken()}
        {section === 'members' && renderMembers()}
        {section === 'mock' && renderMock()}
        {section === 'scripts' && renderScripts()}
        {section === 'danger' && renderDanger()}
      </div>
    </div>
  );
};

export default ProjectSettingsPage;
