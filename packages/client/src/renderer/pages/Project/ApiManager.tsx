/**
 * ApiManager - API Management page (接口管理)
 * Left: API tree (groups → endpoints)
 * Right: API detail editor with mode tabs (调试/设计/文档/用例/Mock)
 */
import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  Row, Col, Tree, Button, Input, Select, Tabs, Table, Space, Card,
  Typography, Modal, Form, message, Popconfirm, Tag, Empty,
  Dropdown, Badge, Switch, Tooltip,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  PlusOutlined, DeleteOutlined, EditOutlined, FolderOutlined,
  SendOutlined, MoreOutlined, FileTextOutlined,
} from '@ant-design/icons';
import { useParams, useNavigate } from 'react-router-dom';
import MonacoEditor from '@monaco-editor/react';
import ApiMethodBadge from '../../components/ApiMethodBadge/ApiMethodBadge';
import RequestBuilder from '../../components/RequestBuilder/RequestBuilder';
import type { RequestBuilderConfig } from '../../components/RequestBuilder/RequestBuilder';
import ResponsePanel from '../../components/ResponsePanel/ResponsePanel';
import type { ResponseData } from '../../components/ResponsePanel/ResponsePanel';
import { useEndpointStore } from '../../stores/endpoint';
import { useProjectStore } from '../../stores/project';
import { useEnvironmentStore, useCurrentEnvironment } from '../../stores/environment';
import { useGlobalVariableStore, getGlobalVariablesMap } from '../../stores/global-variable';
import { endpointApi } from '../../services/endpoint';
import { groupApi } from '../../services/group';
import { testCaseApi } from '../../services/test-case';
import { sendDebugRequest } from '../../services/request-debug';
import { buildScriptContext, executePreScript, executePostScript } from '../../services/script-executor';
import { resolveUrl, buildEnvironmentVariables } from '@apis/shared/utils';
import dayjs from 'dayjs';

const { Option } = Select;

// ─── Types ──────────────────────────────────
interface KeyValueRow {
  key: string;
  value: string;
  enabled: boolean;
  description?: string;
}

// ─── Default Debug Config ────────────────────
const DEFAULT_CONFIG: RequestBuilderConfig = {
  method: 'GET', url: '',
  headers: [{ key: 'Content-Type', value: 'application/json', enabled: true }],
  queryParams: [], body: '{\n  \n}', bodyType: 'json', formData: [],
  authType: 'none', authValue: '', preScript: '', postScript: '',
  proxyEnabled: false, proxyUrl: '', timeout: 30000,
};

// ─── Component ──────────────────────────────
const ApiManagerPage: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const { currentProject } = useProjectStore();
  const {
    groups, endpoints, selectedEndpointId, selectEndpoint,
    setGroups, setEndpoints, addEndpoint, updateEndpoint, removeEndpoint,
  } = useEndpointStore();
  const { environments, currentEnvironmentId, setCurrentEnvironment } = useEnvironmentStore();
  const currentEnvironment = useCurrentEnvironment();

  // Data loading
  const [loading, setLoading] = useState(false);

  // API tree
  const [expandedKeys, setExpandedKeys] = useState<string[]>([]);

  // Group modal
  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [groupForm] = Form.useForm();
  const [editingGroupId, setEditingGroupId] = useState<string | null>(null);
  const [parentGroupId, setParentGroupId] = useState<string | null>(null);

  // Endpoint modal
  const [epModalOpen, setEpModalOpen] = useState(false);
  const [epForm] = Form.useForm();
  const [epTargetGroup, setEpTargetGroup] = useState<string | null>(null);

  // Left sidebar tab: 'api' = 接口列表, 'col' = 测试集合
  const [leftTab, setLeftTab] = useState<'api' | 'col'>('api');

  // Category / Interface selection
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'list' | 'detail'>('list');

  // Search filter for left tree
  const [searchFilter, setSearchFilter] = useState('');

  // Mode tabs (preview/edit/run for detail view)
  const [detailTab, setDetailTab] = useState<'preview' | 'edit' | 'run'>('preview');

  // Old mode tabs (kept for compatibility, hidden in detail view)
  const [modeTab, setModeTab] = useState<'debug' | 'design' | 'docs' | 'testcase' | 'mock'>('design');

  // Design mode tabs
  const [designTab, setDesignTab] = useState('params');

  // Design mode - local state for editing
  const [editingMethod, setEditingMethod] = useState('GET');
  const [editingPath, setEditingPath] = useState('');
  const [editingDesc, setEditingDesc] = useState('');
  const [queryParams, setQueryParams] = useState<KeyValueRow[]>([]);
  const [pathParams, setPathParams] = useState<KeyValueRow[]>([]);
  const [headers, setHeaders] = useState<KeyValueRow[]>([]);
  const [cookies, setCookies] = useState<KeyValueRow[]>([]);
  const [bodyType, setBodyType] = useState('json');
  const [body, setBody] = useState('{}');
  const [authType, setAuthType] = useState('none');
  const [authValue, setAuthValue] = useState('');
  const [preScript, setPreScript] = useState('');
  const [postScript, setPostScript] = useState('');
  const [mockRule, setMockRule] = useState('');
  const [epTags, setEpTags] = useState<{ key: string; value: string }[]>([]);
  const [epStatus, setEpStatus] = useState('development');

  // Debug mode
  const [debugConfig, setDebugConfig] = useState<RequestBuilderConfig>({ ...DEFAULT_CONFIG });
  const [debugResponse, setDebugResponse] = useState<ResponseData | null>(null);
  const [debugLoading, setDebugLoading] = useState(false);
  const [debugError, setDebugError] = useState<string | null>(null);
  const [scriptLogs, setScriptLogs] = useState<string[]>([]);
  const [testResults, setTestResults] = useState<Array<{ name: string; passed: boolean; error?: string }>>([]);
  const abortRef = useRef<AbortController | null>(null);

  // Test Cases state
  const [testCases, setTestCases] = useState<any[]>([]);
  const [tcLoading, setTcLoading] = useState(false);
  const [tcModalOpen, setTcModalOpen] = useState(false);
  const [tcForm] = Form.useForm();
  const [editingTcId, setEditingTcId] = useState<string | null>(null);
  const [tcRunning, setTcRunning] = useState<string | null>(null);
  const [tcRunResults, setTcRunResults] = useState<Record<string, { status: string; body?: string; error?: string }>>({});

  // Load data
  useEffect(() => {
    if (projectId) loadData();
  }, [projectId]);

  // Categories from project
  const categories = useMemo(() => currentProject?.cat || [], [currentProject]);

  // Filtered endpoints by category
  const filteredEndpoints = useMemo(() => {
    if (!selectedCategoryId) return endpoints;
    if (selectedCategoryId === '_all') return endpoints;
    return endpoints.filter(ep => {
      const catId = ep.category || ep.catid || ep.catId;
      return catId === selectedCategoryId;
    });
  }, [endpoints, selectedCategoryId]);

  // Search filter for left tree
  const filteredCategories = useMemo(() => {
    if (!searchFilter) return categories;
    const lower = searchFilter.toLowerCase();
    return categories.filter((cat: any) =>
      cat.name?.toLowerCase().includes(lower)
    );
  }, [categories, searchFilter]);

  const loadData = async () => {
    if (!projectId) return;
    setLoading(true);
    try {
      const [grpRes, epRes] = await Promise.all([
        groupApi.listByProject(projectId),
        endpointApi.listByProject(projectId),
      ]);
      setGroups(grpRes.data as any);
      setEndpoints(epRes.data as any);
    } catch { /* silent */ }
    finally { setLoading(false); }
  };

  // Load test cases when endpoint changes
  useEffect(() => {
    if (selectedEndpointId && projectId) loadTestCases();
    else setTestCases([]);
  }, [selectedEndpointId, projectId]);

  const loadTestCases = async () => {
    if (!projectId) return;
    setTcLoading(true);
    try {
      const { data } = await testCaseApi.list({ projectId, interfaceId: selectedEndpointId || undefined } as any);
      setTestCases((data as any[]) || []);
    } catch { /* silent */ }
    finally { setTcLoading(false); }
  };

  // ─── Test Case CRUD ─────────────────────
  const handleCreateTc = () => {
    setEditingTcId(null);
    tcForm.resetFields();
    setTcModalOpen(true);
  };

  const handleEditTc = (tc: any) => {
    setEditingTcId(tc._id);
    tcForm.setFieldsValue({
      casename: tc.casename,
      testScript: tc.testScript || '',
      enableScript: tc.enableScript || false,
    });
    setTcModalOpen(true);
  };

  const handleTcSave = async () => {
    const values = await tcForm.validateFields();
    try {
      if (editingTcId) {
        await testCaseApi.update(editingTcId, values);
        message.success('用例已更新');
      } else {
        await testCaseApi.create({
          casename: values.casename,
          colId: 'default',
          projectId: projectId!,
          interfaceId: selectedEndpointId!,
          testScript: values.testScript,
          enableScript: values.enableScript,
        } as any);
        message.success('用例已创建');
      }
      setTcModalOpen(false);
      loadTestCases();
    } catch (err: any) {
      message.error(err?.response?.data?.message || err?.message || '操作失败');
    }
  };

  const handleDeleteTc = async (tcId: string) => {
    try {
      await testCaseApi.delete(tcId);
      message.success('用例已删除');
      loadTestCases();
    } catch (err: any) {
      message.error(err?.response?.data?.message || '删除失败');
    }
  };

  const handleRunTc = async (tc: any) => {
    setTcRunning(tc._id);
    try {
      const { data } = await testCaseApi.run(tc._id);
      setTcRunResults(prev => ({
        ...prev,
        [tc._id]: { status: data.status || 'ok', body: data.message },
      }));
      message.success('用例执行完成');
    } catch (err: any) {
      setTcRunResults(prev => ({
        ...prev,
        [tc._id]: { status: 'error', error: err?.response?.data?.message || err.message },
      }));
      message.error('用例执行失败');
    } finally {
      setTcRunning(null);
    }
  };

  const selectedEndpoint = endpoints.find(e => e._id === selectedEndpointId);

  // On select endpoint, populate editing fields
  useEffect(() => {
    if (!selectedEndpoint) {
      resetEditorFields();
      return;
    }
    const ep = selectedEndpoint as any;
    setEditingMethod(ep.method || 'GET');
    setEditingPath(ep.path || '');
    setEditingDesc(ep.description || '');
    setQueryParams((ep.request?.queryParams || []).map((p: any) => ({ ...p, enabled: p.enabled ?? true })));
    setPathParams((ep.request?.pathParams || []).map((p: any) => ({ ...p, enabled: p.enabled ?? true })));
    setHeaders((ep.request?.headers || []).map((h: any) => ({ ...h, enabled: h.enabled ?? true })));
    setBodyType(ep.request?.body?.contentType || 'json');
    setBody(ep.request?.body?.rawExample || '{}');
    setAuthType('none');
    setAuthValue('');
    setPreScript('');
    setPostScript('');
    setMockRule(ep.mockRule || '');
    setEpTags(ep.tags || []);
    setEpStatus(ep.status || 'development');

    // Also set debug config
    setDebugConfig({
      ...DEFAULT_CONFIG,
      method: ep.method || 'GET',
      url: ep.path || '',
      headers: [{ key: 'Content-Type', value: 'application/json', enabled: true }],
    });
  }, [selectedEndpoint]);

  const resetEditorFields = () => {
    setEditingMethod('GET');
    setEditingPath('');
    setEditingDesc('');
    setQueryParams([]);
    setPathParams([]);
    setHeaders([]);
    setCookies([]);
    setBodyType('json');
    setBody('{}');
    setAuthType('none');
    setAuthValue('');
    setPreScript('');
    setPostScript('');
    setMockRule('');
    setEpTags([]);
    setEpStatus('development');
  };

  // ─── Group CRUD ──────────────────────────
  const handleAddGroup = (parentId: string | null = null) => {
    setEditingGroupId(null);
    setParentGroupId(parentId);
    groupForm.resetFields();
    setGroupModalOpen(true);
  };

  const handleEditGroup = (groupId: string) => {
    const group = groups.find(g => g._id === groupId);
    if (!group) return;
    setEditingGroupId(groupId);
    setParentGroupId(null);
    groupForm.setFieldsValue({ name: group.name, description: group.description });
    setGroupModalOpen(true);
  };

  const handleGroupSave = async () => {
    const values = await groupForm.validateFields();
    try {
      if (editingGroupId) {
        await groupApi.update(editingGroupId, values);
        message.success('分组已更新');
      } else {
        await groupApi.create({ ...values, project: projectId!, parent: parentGroupId });
        message.success('分组已创建');
      }
      setGroupModalOpen(false);
      loadData();
    } catch (err: any) {
      message.error(err?.response?.data?.message || '操作失败');
    }
  };

  const handleDeleteGroup = async (groupId: string) => {
    try {
      await groupApi.delete(groupId);
      message.success('分组已删除');
      loadData();
    } catch (err: any) {
      message.error(err?.response?.data?.message || '删除失败');
    }
  };

  // ─── Endpoint CRUD ────────────────────────
  const handleAddEndpoint = (groupId: string) => {
    setEpTargetGroup(groupId);
    epForm.resetFields();
    setEpModalOpen(true);
  };

  const handleEpSave = async () => {
    const values = await epForm.validateFields();
    try {
      await endpointApi.create({
        ...values,
        group: epTargetGroup!,
        project: projectId!,
      });
      message.success('接口已创建');
      setEpModalOpen(false);
      loadData();
    } catch (err: any) {
      message.error(err?.response?.data?.message || '创建失败');
    }
  };

  const handleDeleteEndpoint = async (epId: string) => {
    try {
      await endpointApi.delete(epId);
      if (selectedEndpointId === epId) selectEndpoint(null);
      message.success('接口已删除');
      loadData();
    } catch (err: any) {
      message.error(err?.response?.data?.message || '删除失败');
    }
  };

  // ─── Save Design Changes ─────────────────
  const handleSaveDesign = async () => {
    if (!selectedEndpointId) return;
    try {
      await endpointApi.update(selectedEndpointId, {
        method: editingMethod as any,
        path: editingPath,
        description: editingDesc,
        status: epStatus as any,
        tags: epTags,
        markdown: editingDesc,
        request: {
          pathParams: pathParams as any,
          queryParams: queryParams as any,
          headers: headers as any,
          body: { contentType: bodyType as any, schema: [], rawExample: body },
        },
        // YApi-style fields
        reqQuery: queryParams.map(p => ({ name: p.key, value: p.value, required: p.enabled ? '1' : '0', desc: p.description || '', example: '' })),
        reqHeaders: headers.map(h => ({ name: h.key, value: h.value, required: h.enabled ? '1' : '0', desc: h.description || '', example: '' })),
        reqParams: pathParams.map(p => ({ name: p.key, desc: p.description || '', example: p.value })),
        reqBodyType: bodyType as any,
        reqBodyOther: body,
        resBodyType: 'json' as any,
        resBody: '',
      });
      message.success('接口已保存');
      loadData();
    } catch (err: any) {
      message.error(err?.response?.data?.message || '保存失败');
    }
  };

  // ─── Debug Mode - Send Request ───────────
  const handleSendDebug = useCallback(async () => {
    setDebugLoading(true);
    setDebugError(null);
    setDebugResponse(null);
    setScriptLogs([]);
    setTestResults([]);
    const startTime = Date.now();

    try {
      const envId = useEnvironmentStore.getState().currentEnvironmentId;
      const env = environments.find(e => e._id === envId);
      const envVars = buildEnvironmentVariables(env as any);
      const globalVars = getGlobalVariablesMap();
      const { url: resolvedUrl } = resolveUrl(debugConfig.url, {
        environment: envVars, global: globalVars, local: {},
      });

      const reqHeaders: Record<string, string> = {};
      for (const h of debugConfig.headers) {
        if (h.enabled && h.key) reqHeaders[h.key] = h.value;
      }
      if (debugConfig.authType === 'bearer' && debugConfig.authValue) {
        reqHeaders['Authorization'] = `Bearer ${debugConfig.authValue}`;
      } else if (debugConfig.authType === 'basic' && debugConfig.authValue) {
        reqHeaders['Authorization'] = `Basic ${btoa(debugConfig.authValue)}`;
      }

      const preCtx = buildScriptContext(
        { method: debugConfig.method, url: resolvedUrl, headers: reqHeaders, body: debugConfig.body },
        envVars, globalVars,
      );
      const preResult = await executePreScript(debugConfig.preScript || '', preCtx);
      if (preResult.logs.length > 0) {
        setScriptLogs(prev => [...prev, ...preResult.logs.map(l => `[Pre] ${l}`)]);
      }
      for (const [key, value] of Object.entries(preResult.headers)) {
        if (value) reqHeaders[key] = value; else if (value === '') delete reqHeaders[key];
      }

      const qp: Record<string, string> = {};
      for (const p of debugConfig.queryParams) {
        if (p.enabled && p.key) qp[p.key] = p.value;
      }

      const result = await sendDebugRequest({
        method: debugConfig.method, url: resolvedUrl, headers: reqHeaders, queryParams: qp,
        body: ['json', 'xml', 'raw'].includes(debugConfig.bodyType) ? debugConfig.body : undefined,
        bodyType: debugConfig.bodyType,
        formData: debugConfig.bodyType === 'form-data' ? debugConfig.formData.map(f => ({
          key: f.key, value: f.value, type: 'text' as const,
        })) : undefined,
        timeout: debugConfig.timeout || 30000,
        proxyUrl: debugConfig.proxyEnabled ? debugConfig.proxyUrl : undefined,
      });

      if (result.success && result.data) {
        setDebugResponse(result.data);
      } else {
        setDebugError(result.error?.message || 'Request failed');
      }
    } catch (err: any) {
      setDebugError(err.message || 'Unknown error');
    } finally {
      setDebugLoading(false);
    }
  }, [debugConfig, environments]);

  // Ctrl+Enter to send
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.key === 'Enter') {
        e.preventDefault();
        if (modeTab === 'debug') handleSendDebug();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleSendDebug, modeTab]);

  // ─── Tree Data ───────────────────────────
  const getGroupContextMenu = (groupId: string) => ({
    items: [
      { key: 'add-ep', icon: <PlusOutlined />, label: '新建接口', onClick: () => handleAddEndpoint(groupId) },
      { key: 'add-group', icon: <FolderOutlined />, label: '新建子分组', onClick: () => handleAddGroup(groupId) },
      { type: 'divider' as const },
      { key: 'edit', icon: <EditOutlined />, label: '重命名', onClick: () => handleEditGroup(groupId) },
      { key: 'delete', icon: <DeleteOutlined />, label: '删除', danger: true, onClick: () => handleDeleteGroup(groupId) },
    ],
  });

  const getEndpointContextMenu = (epId: string, groupId: string) => ({
    items: [
      { key: 'edit', icon: <EditOutlined />, label: '编辑', onClick: () => selectEndpoint(epId) },
      { key: 'debug', icon: <SendOutlined />, label: '调试', onClick: () => { selectEndpoint(epId); setModeTab('debug'); } },
      { type: 'divider' as const },
      { key: 'delete', icon: <DeleteOutlined />, label: '删除', danger: true, onClick: () => handleDeleteEndpoint(epId) },
    ],
  });

  // Build tree: root groups first, then child groups as nested
  const rootGroups = groups.filter(g => !g.parent);
  const getChildGroups = (parentId: string) => groups.filter(g => g.parent === parentId);

  const buildGroupTree = (group: any): any => {
    const children = getChildGroups(group._id);
    const endpointsInGroup = endpoints.filter(e => e.group === group._id);
    const childNodes: any[] = [];

    // Add subgroups
    for (const child of children) {
      childNodes.push(buildGroupTree(child));
    }

    // Add endpoints
    for (const ep of endpointsInGroup) {
      childNodes.push({
        key: 'ep:' + ep._id,
        title: (
          <Dropdown menu={getEndpointContextMenu(ep._id, group._id)} trigger={['contextMenu']}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '2px 4px' }}>
              <ApiMethodBadge method={ep.method as any} />
              <Typography.Text ellipsis style={{ fontSize: 13, maxWidth: 120 }}>
                {ep.name || ep.path}
              </Typography.Text>
            </div>
          </Dropdown>
        ),
        isLeaf: true,
        selectable: true,
      });
    }

    return {
      key: 'grp:' + group._id,
      title: (
        <Dropdown menu={getGroupContextMenu(group._id)} trigger={['contextMenu']}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 4, justifyContent: 'space-between' }}>
            <Space size={4}>
              <FolderOutlined style={{ color: '#faad14', fontSize: 13 }} />
              <Typography.Text style={{ fontSize: 13, fontWeight: 500 }}>{group.name}</Typography.Text>
              <Typography.Text type="secondary" style={{ fontSize: 11 }}>
                ({endpointsInGroup.length})
              </Typography.Text>
            </Space>
            <Space size={2} style={{ opacity: 0.4 }}>
              <Tooltip title="新建接口">
                <Button type="text" size="small" icon={<PlusOutlined style={{ fontSize: 11 }} />}
                  onClick={e => { e.stopPropagation(); handleAddEndpoint(group._id); }} />
              </Tooltip>
            </Space>
          </div>
        </Dropdown>
      ),
      children: childNodes,
    };
  };

  const treeData = rootGroups.map(buildGroupTree);

  // Also show ungrouped endpoints
  const ungroupedEndpoints = endpoints.filter(e => !e.group || !groups.find(g => g._id === e.group));
  if (ungroupedEndpoints.length > 0) {
    treeData.push({
      key: 'ungrouped',
      title: (
        <Typography.Text type="secondary" style={{ fontSize: 12 }}>未分组</Typography.Text>
      ),
      children: ungroupedEndpoints.map(ep => ({
        key: 'ep:' + ep._id,
        title: (
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '2px 4px' }}>
            <ApiMethodBadge method={ep.method as any} />
            <Typography.Text ellipsis style={{ fontSize: 13, maxWidth: 120 }}>
              {ep.name || ep.path}
            </Typography.Text>
          </div>
        ),
        isLeaf: true,
      })),
    });
  }

  // ─── KeyValue Table ──────────────────────
  const renderKeyValueTable = (
    data: KeyValueRow[],
    setData: React.Dispatch<React.SetStateAction<KeyValueRow[]>>,
    showType?: boolean,
  ) => {
    const columns: ColumnsType<KeyValueRow> = [
      {
        title: '', width: 40,
        render: (_: any, record: KeyValueRow) => (
          <Switch size="small" checked={record.enabled} onChange={v => {
            setData(prev => prev.map(r => r === record ? { ...r, enabled: v } : r));
          }} />
        ),
      },
      {
        title: 'Key', dataIndex: 'key', width: 200,
        render: (_: any, record: KeyValueRow, index: number) => (
          <Input size="small" bordered={false} value={record.key} placeholder="Key"
            onChange={e => {
              setData(prev => prev.map((r, i) => i === index ? { ...r, key: e.target.value } : r));
            }} />
        ),
      },
      {
        title: 'Value', dataIndex: 'value',
        render: (_: any, record: KeyValueRow, index: number) => (
          <Input size="small" bordered={false} value={record.value} placeholder="Value"
            onChange={e => {
              setData(prev => prev.map((r, i) => i === index ? { ...r, value: e.target.value } : r));
            }} />
        ),
      },
      ...(showType ? [{
        title: 'Type', width: 120,
        render: (_: any, record: KeyValueRow) => (
          <Select size="small" bordered={false} defaultValue="string" style={{ width: 100 }}>
            <Option value="string">string</Option>
            <Option value="number">number</Option>
            <Option value="integer">integer</Option>
            <Option value="boolean">boolean</Option>
          </Select>
        ),
      }] : []),
      {
        title: '描述', dataIndex: 'description', width: 150,
        render: (_: any, record: KeyValueRow, index: number) => (
          <Input size="small" bordered={false} value={record.description || ''} placeholder="描述"
            onChange={e => {
              setData(prev => prev.map((r, i) => i === index ? { ...r, description: e.target.value } : r));
            }} />
        ),
      },
      {
        title: '', width: 40,
        render: (_: any, record: KeyValueRow, index: number) => (
          <Button type="text" size="small" danger icon={<DeleteOutlined />}
            onClick={() => setData(prev => prev.filter((_, i) => i !== index))} />
        ),
      },
    ];

    return (
      <Table
        size="small"
        columns={columns}
        dataSource={data.map((r, i) => ({ ...r, _idx: i }))}
        rowKey="_idx"
        pagination={false}
        locale={{ emptyText: '暂无数据' }}
        footer={() => (
          <Button type="dashed" block size="small" icon={<PlusOutlined />}
            onClick={() => setData(prev => [...prev, { key: '', value: '', enabled: true }])}>
            添加
          </Button>
        )}
      />
    );
  };

  // ─── Render Design Tab Content ───────────
  const renderDesignContent = () => (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Method + Path bar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 0', borderBottom: '1px solid #f0f0f0' }}>
        <Select value={editingMethod} onChange={setEditingMethod} style={{ width: 100 }}>
          {['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD', 'OPTIONS'].map(m => (
            <Option key={m} value={m}>{m}</Option>
          ))}
        </Select>
        <Input
          value={editingPath}
          onChange={e => setEditingPath(e.target.value)}
          placeholder="/api/resource"
          style={{ flex: 1, fontFamily: 'monospace' }}
          addonBefore={currentEnvironment?.baseUrl || 'http://localhost:3000'}
        />
        <Button type="primary" onClick={handleSaveDesign}>保存</Button>
        <Button icon={<SendOutlined />} onClick={() => setModeTab('debug')}>调试</Button>
      </div>

      {/* Design Tabs */}
      <Tabs
        activeKey={designTab}
        onChange={setDesignTab}
        style={{ flex: 1, overflow: 'auto' }}
        tabBarStyle={{ marginBottom: 0, paddingLeft: 8 }}
      >
        <Tabs.TabPane tab="Params" key="params">
          <div style={{ padding: '12px 16px' }}>
            <Typography.Text strong>Query Parameters</Typography.Text>
            <div style={{ marginTop: 8 }}>{renderKeyValueTable(queryParams, setQueryParams, true)}</div>
            <div style={{ marginTop: 16 }}>
              <Typography.Text strong>Path Parameters</Typography.Text>
              <div style={{ marginTop: 8 }}>{renderKeyValueTable(pathParams, setPathParams, true)}</div>
            </div>
          </div>
        </Tabs.TabPane>

        <Tabs.TabPane tab="Body" key="body">
          <div style={{ padding: 12 }}>
            <Space style={{ marginBottom: 8 }}>
              <Typography.Text strong>Content-Type:</Typography.Text>
              <Select value={bodyType} onChange={setBodyType} style={{ width: 180 }} size="small">
                <Option value="json">application/json</Option>
                <Option value="form-data">multipart/form-data</Option>
                <Option value="x-www-form-urlencoded">application/x-www-form-urlencoded</Option>
                <Option value="xml">application/xml</Option>
                <Option value="raw">raw</Option>
                <Option value="binary">binary</Option>
              </Select>
            </Space>
            <div style={{ border: '1px solid #d9d9d9', borderRadius: 4, overflow: 'hidden' }}>
              <MonacoEditor
                height={300}
                language={bodyType === 'xml' ? 'xml' : 'json'}
                value={body}
                onChange={v => setBody(v || '')}
                options={{ minimap: { enabled: false }, lineNumbers: 'on', scrollBeyondLastLine: false }}
              />
            </div>
          </div>
        </Tabs.TabPane>

        <Tabs.TabPane tab="Headers" key="headers">
          <div style={{ padding: 12 }}>{renderKeyValueTable(headers, setHeaders)}</div>
        </Tabs.TabPane>

        <Tabs.TabPane tab="Cookies" key="cookies">
          <div style={{ padding: 12 }}>{renderKeyValueTable(cookies, setCookies)}</div>
        </Tabs.TabPane>

        <Tabs.TabPane tab="Auth" key="auth">
          <div style={{ padding: 12 }}>
            <Space direction="vertical" style={{ width: '100%' }}>
              <Space>
                <Typography.Text strong>认证类型:</Typography.Text>
                <Select value={authType} onChange={setAuthType} style={{ width: 150 }} size="small">
                  <Option value="none">无</Option>
                  <Option value="bearer">Bearer Token</Option>
                  <Option value="basic">Basic Auth</Option>
                  <Option value="api-key">API Key</Option>
                </Select>
              </Space>
              {authType !== 'none' && (
                <Input.Password
                  value={authValue}
                  onChange={e => setAuthValue(e.target.value)}
                  placeholder={authType === 'bearer' ? 'Bearer token...' : 'Value...'}
                  style={{ maxWidth: 400 }}
                />
              )}
            </Space>
          </div>
        </Tabs.TabPane>

        <Tabs.TabPane tab="前置操作" key="pre-script">
          <div style={{ padding: 12 }}>
            <Typography.Text type="secondary" style={{ marginBottom: 8, display: 'block' }}>
              前置脚本 - 在发送请求之前执行
            </Typography.Text>
            <div style={{ border: '1px solid #d9d9d9', borderRadius: 4, overflow: 'hidden' }}>
              <MonacoEditor
                height={250}
                language="javascript"
                value={preScript}
                onChange={v => setPreScript(v || '')}
                options={{ minimap: { enabled: false }, scrollBeyondLastLine: false }}
              />
            </div>
          </div>
        </Tabs.TabPane>

        <Tabs.TabPane tab="后置操作" key="post-script">
          <div style={{ padding: 12 }}>
            <Typography.Text type="secondary" style={{ marginBottom: 8, display: 'block' }}>
              后置脚本 - 在收到响应后执行
            </Typography.Text>
            <div style={{ border: '1px solid #d9d9d9', borderRadius: 4, overflow: 'hidden' }}>
              <MonacoEditor
                height={250}
                language="javascript"
                value={postScript}
                onChange={v => setPostScript(v || '')}
                options={{ minimap: { enabled: false }, scrollBeyondLastLine: false }}
              />
            </div>
          </div>
        </Tabs.TabPane>

        <Tabs.TabPane tab="设置" key="settings">
          <div style={{ padding: 12 }}>
            <Space direction="vertical" style={{ width: '100%' }} size="middle">
              <div>
                <Typography.Text strong>描述</Typography.Text>
                <Input.TextArea
                  value={editingDesc}
                  onChange={e => setEditingDesc(e.target.value)}
                  placeholder="接口描述..."
                  rows={3}
                />
              </div>
              <div>
                <Typography.Text strong>状态</Typography.Text>
                <div style={{ marginTop: 4 }}>
                  <Select value={epStatus} onChange={setEpStatus} style={{ width: 150 }} size="small">
                    <Option value="development">开发中</Option>
                    <Option value="testing">测试中</Option>
                    <Option value="production">已上线</Option>
                    <Option value="deprecated">已弃用</Option>
                  </Select>
                </div>
              </div>
              <div>
                <Typography.Text strong>Mock 规则</Typography.Text>
                <Input
                  value={mockRule}
                  onChange={e => setMockRule(e.target.value)}
                  placeholder="e.g. @name, @email, custom JSON"
                />
              </div>
            </Space>
          </div>
        </Tabs.TabPane>
      </Tabs>
    </div>
  );

  // ─── Render Debug Tab ────────────────────
  const renderDebugContent = () => (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{ flex: 'none' }}>
        <RequestBuilder config={debugConfig} onChange={setDebugConfig} onSend={handleSendDebug} loading={debugLoading} />
      </div>
      <div style={{ flex: 1, overflow: 'auto', marginTop: 8 }}>
        <Card size="small" title="Response" bodyStyle={{ padding: 0 }}>
          <ResponsePanel response={debugResponse} loading={debugLoading} error={debugError} />
        </Card>
        {(testResults.length > 0 || scriptLogs.length > 0) && (
          <Card size="small" title={
            <Space>
              <span>Tests & Logs</span>
              {testResults.length > 0 && (
                <Tag color={testResults.every(t => t.passed) ? 'success' : 'error'}>
                  {testResults.filter(t => t.passed).length}/{testResults.length} passed
                </Tag>
              )}
            </Space>
          } style={{ marginTop: 8 }}>
            {testResults.map((t, i) => (
              <div key={i} style={{ marginBottom: 4, fontSize: 12 }}>
                <Tag color={t.passed ? 'success' : 'error'}>{t.passed ? 'PASS' : 'FAIL'}</Tag>
                <span>{t.name}</span>
                {!t.passed && t.error && <Typography.Text type="danger" style={{ marginLeft: 8 }}>{t.error}</Typography.Text>}
              </div>
            ))}
            {scriptLogs.length > 0 && (
              <div style={{ background: '#f5f5f5', borderRadius: 4, padding: 8, marginTop: 8, maxHeight: 100, overflow: 'auto' }}>
                {scriptLogs.map((log, i) => (
                  <div key={i} style={{ fontSize: 11, fontFamily: 'monospace', color: '#666' }}>{log}</div>
                ))}
              </div>
            )}
          </Card>
        )}
      </div>
    </div>
  );

  // ─── Render Docs Tab ─────────────────────
  const renderDocsContent = () => (
    <div style={{ padding: 24 }}>
      {selectedEndpoint ? (
        <Card title="文档预览">
          <Typography.Title level={5}>
            <ApiMethodBadge method={editingMethod as any} />
            <span style={{ marginLeft: 8 }}>{editingPath}</span>
          </Typography.Title>
          <Typography.Paragraph>{editingDesc || '暂无描述'}</Typography.Paragraph>
          {queryParams.length > 0 && (
            <div style={{ marginTop: 16 }}>
              <Typography.Text strong>Query Parameters</Typography.Text>
              <Table size="small" dataSource={queryParams.filter(p => p.key)} columns={[
                { title: '参数', dataIndex: 'key' },
                { title: '必填', render: (_: any, r: KeyValueRow) => r.enabled ? '是' : '否' },
                { title: '说明', dataIndex: 'description' },
              ]} pagination={false} rowKey="key" style={{ marginTop: 8 }} />
            </div>
          )}
        </Card>
      ) : (
        <Empty description="请选择一个接口查看文档" />
      )}
    </div>
  );

  // ─── Render TestCase Tab ─────────────────
  const tcColumns: ColumnsType<any> = [
    {
      title: '用例名称', dataIndex: 'casename', key: 'casename',
      render: (text: string, record: any) => (
        <Space>
          <Badge
            status={
              tcRunResults[record._id]?.status === 'ok' ? 'success' :
              tcRunResults[record._id]?.status === 'error' ? 'error' : 'default'
            }
          />
          <a onClick={() => handleEditTc(record)}>{text}</a>
        </Space>
      ),
    },
    {
      title: '状态', dataIndex: 'testStatus', key: 'testStatus', width: 80,
      render: (status: string) => {
        const map: Record<string, { color: string; text: string }> = {
          ok: { color: 'success', text: '通过' },
          invalid: { color: 'warning', text: '无效' },
          error: { color: 'error', text: '错误' },
        };
        const info = map[status];
        return info ? <Tag color={info.color}>{info.text}</Tag> : <Tag>未测</Tag>;
      },
    },
    {
      title: '脚本', dataIndex: 'enableScript', key: 'enableScript', width: 60,
      render: (enabled: boolean) => enabled ? <Tag color="blue">启用</Tag> : <Tag>关闭</Tag>,
    },
    {
      title: '更新时间', dataIndex: 'updatedAt', key: 'updatedAt', width: 140,
      render: (d: string) => d ? dayjs(d).format('MM-DD HH:mm') : '-',
    },
    {
      title: '操作', key: 'action', width: 160,
      render: (_: any, record: any) => (
        <Space size={4}>
          <Button type="link" size="small" icon={<SendOutlined />}
            loading={tcRunning === record._id}
            onClick={() => handleRunTc(record)}>
            运行
          </Button>
          <Button type="link" size="small" icon={<EditOutlined />}
            onClick={() => handleEditTc(record)}>
            编辑
          </Button>
          <Popconfirm title="删除此用例？" onConfirm={() => handleDeleteTc(record._id)}>
            <Button type="link" size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  const renderTestCaseContent = () => (
    <div style={{ padding: '16px 24px', height: '100%', display: 'flex', flexDirection: 'column' }}>
      {selectedEndpoint ? (
        <>
          {/* Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <Space>
              <Typography.Title level={5} style={{ margin: 0 }}>测试用例</Typography.Title>
              <Typography.Text type="secondary" style={{ fontSize: 13 }}>
                ({testCases.length} 个用例)
              </Typography.Text>
            </Space>
            <Button type="primary" icon={<PlusOutlined />} size="small" onClick={handleCreateTc}>
              新建用例
            </Button>
          </div>

          {/* Case list */}
          <Table
            size="small"
            columns={tcColumns}
            dataSource={testCases}
            rowKey="_id"
            loading={tcLoading}
            pagination={false}
            locale={{ emptyText: <Empty description="暂无测试用例，点击'新建用例'创建" image={Empty.PRESENTED_IMAGE_SIMPLE} /> }}
            expandable={{
              expandedRowRender: (record: any) => (
                <div style={{ padding: '12px 24px', background: '#fafafa' }}>
                  <Space direction="vertical" style={{ width: '100%' }} size="middle">
                    {record.testScript ? (
                      <div>
                        <Typography.Text strong>测试脚本</Typography.Text>
                        <div style={{
                          border: '1px solid #d9d9d9', borderRadius: 4, overflow: 'hidden', marginTop: 4,
                        }}>
                          <MonacoEditor
                            height={150}
                            language="javascript"
                            value={record.testScript}
                            options={{ readOnly: true, minimap: { enabled: false }, scrollBeyondLastLine: false }}
                          />
                        </div>
                      </div>
                    ) : (
                      <Typography.Text type="secondary">无测试脚本</Typography.Text>
                    )}
                    {tcRunResults[record._id] && (
                      <div>
                        <Typography.Text strong>最近运行结果</Typography.Text>
                        <pre style={{
                          marginTop: 4, padding: 8, background: '#fff',
                          border: '1px solid #e8e8e8', borderRadius: 4,
                          fontSize: 12, maxHeight: 120, overflow: 'auto',
                        }}>
                          {tcRunResults[record._id].body || tcRunResults[record._id].error || JSON.stringify(tcRunResults[record._id], null, 2)}
                        </pre>
                      </div>
                    )}
                  </Space>
                </div>
              ),
              rowExpandable: (record: any) => !!record.testScript || !!tcRunResults[record._id],
            }}
          />

          {/* Create/Edit Test Case Modal */}
          <Modal
            title={editingTcId ? '编辑测试用例' : '新建测试用例'}
            open={tcModalOpen}
            onOk={handleTcSave}
            onCancel={() => setTcModalOpen(false)}
            okText="保存"
            cancelText="取消"
            width={700}
          >
            <Form form={tcForm} layout="vertical">
              <Form.Item name="casename" label="用例名称" rules={[{ required: true, message: '请输入用例名称' }]}>
                <Input placeholder="例如：验证 GET 请求返回200" />
              </Form.Item>
              <Form.Item name="enableScript" label="启用脚本" valuePropName="checked" initialValue={false}>
                <Switch />
              </Form.Item>
              <Form.Item name="testScript" label="测试脚本 (JavaScript)">
                <div style={{ border: '1px solid #d9d9d9', borderRadius: 4, overflow: 'hidden' }}>
                  <MonacoEditor
                    height={250}
                    language="javascript"
                    value={tcForm.getFieldValue('testScript') || ''}
                    onChange={v => tcForm.setFieldsValue({ testScript: v })}
                    options={{ minimap: { enabled: false }, scrollBeyondLastLine: false }}
                  />
                </div>
                <Typography.Text type="secondary" style={{ fontSize: 12, display: 'block', marginTop: 4 }}>
                  可使用 assert 进行断言，通过 status/body/header/params 获取请求上下文
                </Typography.Text>
              </Form.Item>
            </Form>
          </Modal>
        </>
      ) : (
        <Empty description="请先选择一个接口" style={{ marginTop: 80 }} />
      )}
    </div>
  );

  // ─── Render Mock Tab ─────────────────────
  const renderMockContent = () => (
    <div style={{ padding: 24 }}>
      <Card title="Mock 配置">
        {selectedEndpoint ? (
          <Space direction="vertical" style={{ width: '100%' }}>
            <div>
              <Typography.Text strong>Mock 规则</Typography.Text>
              <Input.TextArea
                value={mockRule}
                onChange={e => setMockRule(e.target.value)}
                placeholder="输入 JSON 或 Mock.js 规则..."
                rows={8}
                style={{ marginTop: 8 }}
              />
            </div>
            <Button type="primary" onClick={handleSaveDesign}>保存 Mock 配置</Button>
            <div style={{ marginTop: 16 }}>
              <Typography.Text strong>Mock URL:</Typography.Text>
              <Typography.Text code style={{ marginLeft: 8 }}>
                {currentEnvironment?.baseUrl || 'http://localhost:3000'}/mock{editingPath}
              </Typography.Text>
            </div>
          </Space>
        ) : (
          <Empty description="请选择一个接口配置 Mock" />
        )}
      </Card>
    </div>
  );

  // ─── Main Render ─────────────────────────
  return (
    <div style={{ height: 'calc(100vh - 140px)', display: 'flex', background: '#fff' }}>
      {/* Left: API Tree */}
      <div style={{ width: 260, borderRight: '1px solid #f0f0f0', display: 'flex', flexDirection: 'column', flexShrink: 0 }}>
        <div style={{ padding: '8px 12px', borderBottom: '1px solid #f0f0f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography.Text strong style={{ fontSize: 13 }}>接口列表</Typography.Text>
          <Space size={4}>
            <Tooltip title="新建分组">
              <Button type="text" size="small" icon={<FolderOutlined />} onClick={() => handleAddGroup(null)} />
            </Tooltip>
          </Space>
        </div>
        <div style={{ flex: 1, overflow: 'auto', padding: '4px 0' }}>
          {treeData.length > 0 ? (
            <Tree
              treeData={treeData}
              selectedKeys={selectedEndpointId ? ['ep:' + selectedEndpointId] : []}
              expandedKeys={expandedKeys}
              onExpand={keys => setExpandedKeys(keys as string[])}
              onSelect={(keys) => {
                const key = keys[0] as string;
                if (key?.startsWith('ep:')) {
                  selectEndpoint(key.replace('ep:', ''));
                } else if (key?.startsWith('grp:')) {
                  // toggle expand handled by onExpand
                }
              }}
              blockNode
              showIcon={false}
              style={{ fontSize: 13 }}
            />
          ) : (
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无接口，请先创建分组"
              style={{ marginTop: 40 }}>
              <Button type="primary" size="small" icon={<FolderOutlined />}
                onClick={() => handleAddGroup(null)}>
                新建分组
              </Button>
            </Empty>
          )}
        </div>
      </div>

      {/* Right: Content */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {/* Mode Tabs */}
        <Tabs
          activeKey={modeTab}
          onChange={k => setModeTab(k as any)}
          tabBarStyle={{ paddingLeft: 16, marginBottom: 0, borderBottom: '1px solid #f0f0f0' }}
          style={{ flexShrink: 0 }}
        >
          <Tabs.TabPane tab="调试" key="debug" />
          <Tabs.TabPane tab="设计" key="design" />
          <Tabs.TabPane tab="文档预览" key="docs" />
          <Tabs.TabPane tab="测试用例" key="testcase" />
          <Tabs.TabPane tab="Mock" key="mock" />
        </Tabs>

        {/* Content area */}
        <div style={{ flex: 1, overflow: 'auto', padding: 8 }}>
          {!selectedEndpoint && modeTab !== 'design' ? (
            <Empty description="请从左侧选择一个接口" style={{ marginTop: 80 }} />
          ) : modeTab === 'debug' ? renderDebugContent() :
             modeTab === 'design' ? renderDesignContent() :
             modeTab === 'docs' ? renderDocsContent() :
             modeTab === 'testcase' ? renderTestCaseContent() :
             renderMockContent()}
        </div>
      </div>

      {/* Group Modal */}
      <Modal
        title={editingGroupId ? '编辑分组' : '新建分组'}
        open={groupModalOpen}
        onOk={handleGroupSave}
        onCancel={() => setGroupModalOpen(false)}
        okText="保存"
        cancelText="取消"
      >
        <Form form={groupForm} layout="vertical">
          <Form.Item name="name" label="分组名称" rules={[{ required: true, message: '请输入名称' }]}>
            <Input placeholder="例如：用户管理" />
          </Form.Item>
          <Form.Item name="description" label="描述">
            <Input.TextArea rows={2} placeholder="可选描述" />
          </Form.Item>
        </Form>
      </Modal>

      {/* Endpoint Modal */}
      <Modal
        title="新建接口"
        open={epModalOpen}
        onOk={handleEpSave}
        onCancel={() => setEpModalOpen(false)}
        okText="创建"
        cancelText="取消"
      >
        <Form form={epForm} layout="vertical">
          <Form.Item name="name" label="接口名称" rules={[{ required: true }]}>
            <Input placeholder="例如：获取用户列表" />
          </Form.Item>
          <Form.Item name="method" label="请求方法" rules={[{ required: true }]} initialValue="GET">
            <Select>
              {['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD', 'OPTIONS'].map(m => (
                <Option key={m} value={m}>{m}</Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="path" label="接口路径" rules={[{ required: true }]}>
            <Input placeholder="/api/users" />
          </Form.Item>
          <Form.Item name="description" label="描述">
            <Input.TextArea rows={2} placeholder="可选描述" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default ApiManagerPage;
