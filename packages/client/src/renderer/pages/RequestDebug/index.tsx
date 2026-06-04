/**
 * RequestDebug Page
 * 接口调试主页面 - 请求构造 + 响应展示 + 历史记录 + 环境变量
 */
import React, { useState, useCallback, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Row, Col, Card, Select, Typography, Tag, Space, Drawer, List, Button,
  Popconfirm, Tooltip, message, Badge, Dropdown, Segmented,
} from 'antd';
import {
  DeleteOutlined, ReloadOutlined, CopyOutlined, HistoryOutlined,
  EnvironmentOutlined, StarOutlined, StarFilled, ClearOutlined,
} from '@ant-design/icons';
import { useRequest } from 'ahooks';
import dayjs from 'dayjs';
import RequestBuilder from '../../components/RequestBuilder/RequestBuilder';
import type { RequestBuilderConfig } from '../../components/RequestBuilder/RequestBuilder';
import ResponsePanel from '../../components/ResponsePanel/ResponsePanel';
import type { ResponseData } from '../../components/ResponsePanel/ResponsePanel';
import { sendDebugRequest } from '../../services/request-debug';
import {
  buildScriptContext,
  executePreScript,
  executePostScript,
} from '../../services/script-executor';
import { useEndpointStore } from '../../stores/endpoint';
import { useEnvironmentStore, useCurrentEnvironment } from '../../stores/environment';
import { useGlobalVariableStore, getGlobalVariablesMap } from '../../stores/global-variable';
import { useProjectStore } from '../../stores/project';
import { resolveUrl, buildEnvironmentVariables } from '@apis/shared/utils';
import request from '../../services/request';

// ─── 默认配置 ───────────────────────────────
const DEFAULT_CONFIG: RequestBuilderConfig = {
  method: 'GET',
  url: '',
  headers: [
    { key: 'Content-Type', value: 'application/json', enabled: true },
    { key: 'Accept', value: '*/*', enabled: true },
  ],
  queryParams: [],
  body: '{\n  \n}',
  bodyType: 'json',
  formData: [],
  authType: 'none',
  authValue: '',
  preScript: '// Pre-request script\n',
  postScript: '// Test script after response\npm.test("Status is 200", () => {\n  pm.response.to.have.status(200);\n});\n',
  proxyEnabled: false,
  proxyUrl: '',
  timeout: 30000,
};

const RequestDebugPage: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();

  // ─── State ───────────────────────────────
  const [config, setConfig] = useState<RequestBuilderConfig>({ ...DEFAULT_CONFIG });
  const [response, setResponse] = useState<ResponseData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [historyVisible, setHistoryVisible] = useState(false);
  const [pinnedOnly, setPinnedOnly] = useState(false);
  const [scriptLogs, setScriptLogs] = useState<string[]>([]);
  const [testResults, setTestResults] = useState<Array<{ name: string; passed: boolean; error?: string }>>([]);
  const abortRef = useRef<AbortController | null>(null);

  // ─── Stores ─────────────────────────────
  const { endpoints, selectedEndpointId, selectEndpoint } = useEndpointStore();
  const { environments, currentEnvironmentId, setCurrentEnvironment } = useEnvironmentStore();
  const currentEnvironment = useCurrentEnvironment();
  const { currentProject } = useProjectStore();

  // ─── Load Request History ──────────────────
  const { data: historyData, run: refreshHistory, mutate: mutateHistory } = useRequest(
    async () => {
      const params: Record<string, any> = {
        limit: pinnedOnly ? 100 : 50,
        ...(projectId && { projectId }),
      };
      const { data } = await request.get('/api/request-history', { params });
      return data;
    },
    { refreshDeps: [projectId, pinnedOnly] },
  );

  // ─── Load Endpoint ─────────────────────────
  const loadEndpoint = useCallback(async (endpointId: string) => {
    try {
      const { data: ep } = await request.get(`/api/endpoints/${endpointId}`);
      if (!ep) return;

      // 解析环境变量 => 填充 URL
      const envId = useEnvironmentStore.getState().currentEnvironmentId;
      const env = environments.find((e) => e._id === envId);
      const envVars = buildEnvironmentVariables(env);
      const { url: resolvedUrl } = resolveUrl(ep.path || '', {
        environment: envVars,
        local: {},
      });

      const baseUrl = env?.baseUrl || '';
      const fullUrl = ep.fullPath || `${baseUrl}${resolvedUrl || ep.path}`;

      // 根据接口定义构建 Headers
      const headersFromEndpoint = [
        { key: 'Content-Type', value: 'application/json', enabled: true },
      ];
      if (ep.headers) {
        Object.entries(ep.headers).forEach(([k, v]) => {
          const existing = headersFromEndpoint.find((h) => h.key === k);
          if (existing) existing.value = v as string;
          else headersFromEndpoint.push({ key: k, value: v as string, enabled: true });
        });
      }

      // 根据 bodyType 预设 body
      let bodyStr = config.body;
      if (ep.bodyType === 'json' && ep.requestBody) {
        bodyStr = typeof ep.requestBody === 'string' ? ep.requestBody : JSON.stringify(ep.requestBody, null, 2);
      }

      setConfig({
        ...config,
        method: ep.method || 'GET',
        url: fullUrl,
        headers: headersFromEndpoint,
        body: bodyStr,
        bodyType: (ep.bodyType as any) || 'json',
      });

      selectEndpoint(endpointId);
    } catch {
      // ignore
    }
  }, [environments, config]);

  // ─── Send Request ──────────────────────────
  const handleSend = useCallback(async () => {
    setLoading(true);
    setError(null);
    setResponse(null);
    setScriptLogs([]);
    setTestResults([]);

    const startTime = Date.now();

    try {
      // 解析环境变量（含全局变量）
      const envId = useEnvironmentStore.getState().currentEnvironmentId;
      const env = environments.find((e) => e._id === envId);
      const envVars = buildEnvironmentVariables(env as any);
      const globalVars = getGlobalVariablesMap();
      const { url: resolvedUrl } = resolveUrl(config.url, {
        environment: envVars,
        global: globalVars,
        local: {},
      });

      // 构建 headers
      const headers: Record<string, string> = {};
      for (const h of config.headers) {
        if (h.enabled && h.key) headers[h.key] = h.value;
      }

      // Auth
      if (config.authType === 'bearer' && config.authValue) {
        headers['Authorization'] = `Bearer ${config.authValue}`;
      } else if (config.authType === 'basic' && config.authValue) {
        headers['Authorization'] = `Basic ${btoa(config.authValue)}`;
      } else if (config.authType === 'api-key' && config.authValue) {
        headers['X-API-Key'] = config.authValue;
      }

      // ─── 执行 Pre-request Script ──────────────
      const preScriptCtx = buildScriptContext(
        { method: config.method, url: resolvedUrl, headers, body: config.body },
        envVars,
        globalVars,
      );

      const preResult = await executePreScript(config.preScript || '', preScriptCtx);
      if (preResult.logs.length > 0) {
        setScriptLogs((prev) => [...prev, ...preResult.logs.map((l) => `[Pre] ${l}`)]);
      }

      // 应用前置脚本修改的 headers
      for (const [key, value] of Object.entries(preResult.headers)) {
        if (value) headers[key] = value;
        else if (value === '') delete headers[key];
      }

      // 构建 queryParams
      const queryParams: Record<string, string> = {};
      for (const p of config.queryParams) {
        if (p.enabled && p.key) queryParams[p.key] = p.value;
      }

      // 发送请求
      const result = await sendDebugRequest({
        method: config.method,
        url: resolvedUrl,
        headers,
        queryParams,
        body: config.bodyType === 'json' || config.bodyType === 'xml' || config.bodyType === 'raw' ? config.body : undefined,
        bodyType: config.bodyType,
        formData: config.bodyType === 'form-data' ? config.formData.map((f) => ({
          key: f.key,
          value: f.value,
          type: 'text' as const,
        })) : undefined,
        timeout: config.timeout || 30000,
        proxyUrl: config.proxyEnabled ? config.proxyUrl : undefined,
      });

      if (result.success && result.data) {
        setResponse(result.data);

        // ─── 执行 Post-response Script ────────────
        const postScriptCtx = buildScriptContext(
          { method: config.method, url: resolvedUrl, headers, body: config.body },
          envVars,
          globalVars,
        );

        const responseHeaders: Record<string, string> = {};
        Object.entries(result.data.headers).forEach(([k, v]) => {
          responseHeaders[k] = Array.isArray(v) ? v.join(', ') : String(v);
        });

        const postResult = await executePostScript(
          config.postScript || '',
          postScriptCtx,
          {
            statusCode: result.data.statusCode,
            statusMessage: result.data.statusMessage,
            headers: responseHeaders,
            body: result.data.body,
            duration: result.data.duration,
          },
        );

        // 合并日志和测试结果
        if (postResult.logs.length > 0) {
          setScriptLogs((prev) => [...prev, ...postResult.logs.map((l) => `[Post] ${l}`)]);
        }
        if (postResult.testResults.length > 0) {
          setTestResults(postResult.testResults);
        }

        // 自动保存到历史记录（异步，不阻塞 UI）
        request.post('/api/request-history', {
          method: config.method,
          url: resolvedUrl,
          headers,
          queryParams,
          body: config.body,
          bodyType: config.bodyType,
          statusCode: result.data.statusCode,
          responseHeaders: Object.fromEntries(
            Object.entries(result.data.headers).map(([k, v]) => [k, Array.isArray(v) ? v.join(', ') : v])
          ),
          responseBody: result.data.body,
          responseSize: result.data.size,
          startedAt: new Date(startTime).toISOString(),
          endedAt: new Date(Date.now()).toISOString(),
          duration: result.data.duration,
          projectId: projectId || undefined,
          endpointId: selectedEndpointId || undefined,
          environmentId: envId || undefined,
          environmentName: env?.name || undefined,
          testResults: postResult.testResults || undefined,
        }).catch(() => {});
      } else {
        setError(result.error?.message || 'Request failed');
        // 保存失败记录
        request.post('/api/request-history', {
          method: config.method,
          url: resolvedUrl,
          startedAt: new Date(startTime).toISOString(),
          endedAt: new Date(Date.now()).toISOString(),
          duration: Date.now() - startTime,
          error: result.error?.message || 'Request failed',
          errorCode: result.error?.code || 'UNKNOWN',
          projectId: projectId || undefined,
          endpointId: selectedEndpointId || undefined,
        }).catch(() => {});
      }
    } catch (err: any) {
      setError(err.message || 'Unknown error');
    } finally {
      setLoading(false);
      // 刷新历史列表
      setTimeout(() => refreshHistory(), 500);
    }
  }, [config, environments, projectId, selectedEndpointId]);

  // ─── Replay from History ───────────────────
  const handleReplay = useCallback((item: any) => {
    const h = {
      ...config,
      method: item.method,
      url: item.url,
      headers: item.headers
        ? Object.entries(item.headers as Record<string, string>).map(([k, v]) => ({
            key: k,
            value: v,
            enabled: true,
          }))
        : config.headers,
      body: item.body || '{}',
      bodyType: (item.bodyType as any) || 'json',
    };
    if (item.queryParams) {
      h.queryParams = Object.entries(item.queryParams as Record<string, string>).map(
        ([k, v]) => ({ key: k, value: v, enabled: true })
      );
    }
    setConfig(h);
    setHistoryVisible(false);
    message.success('Request loaded from history');
  }, [config]);

  // ─── Toggle Pin ────────────────────────────
  const handleTogglePin = async (id: string, isPinned: boolean) => {
    try {
      await request.patch(`/api/request-history/${id}`, { isPinned: !isPinned });
      refreshHistory();
    } catch {
      message.error('Failed to update');
    }
  };

  // ─── Delete History ────────────────────────
  const handleDeleteHistory = async (id: string) => {
    try {
      await request.delete(`/api/request-history/${id}`);
      refreshHistory();
      message.success('Deleted');
    } catch {
      message.error('Failed to delete');
    }
  };

  // ─── Clear All History ─────────────────────
  const handleClearAll = async () => {
    if (!projectId) return;
    try {
      await request.delete(`/api/request-history/project/${projectId}`);
      refreshHistory();
      message.success('All history cleared');
    } catch {
      message.error('Failed to clear history');
    }
  };

  // ─── 从列表选中接口 ───────────────────────
  const handleSelectEndpoint = (epId: string) => {
    loadEndpoint(epId);
  };

  // 快捷键 Ctrl+S 发送
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.key === 'Enter') {
        e.preventDefault();
        handleSend();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleSend]);

  return (
    <div style={{ height: 'calc(100vh - 140px)', display: 'flex', flexDirection: 'column' }}>
      {/* Top Bar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
        <Typography.Title level={4} style={{ margin: 0 }}>
          {currentProject?.name || 'API Debug'}
        </Typography.Title>
        <span style={{ flex: 1 }} />

        {/* Environment Selector */}
        <Space>
          <EnvironmentOutlined />
          <Select
            value={currentEnvironment?._id || ''}
            onChange={(id) => setCurrentEnvironment(id)}
            style={{ minWidth: 160 }}
            placeholder="Select environment"
            options={environments.map((env: any) => ({
              value: env._id,
              label: (
                <Space>
                  <Badge status={env.name === 'production' ? 'error' : 'processing'} />
                  {env.name}
                  {env.baseUrl && (
                    <Typography.Text type="secondary" style={{ fontSize: 11 }}>
                      ({env.baseUrl})
                    </Typography.Text>
                  )}
                </Space>
              ),
            }))}
            notFoundContent="No environments"
          />
          <Button
            size="small"
            onClick={() => navigate(`/projects/${projectId}/environments`)}
            icon={<EnvironmentOutlined />}
          >
            Manage
          </Button>
        </Space>
      </div>

      {/* Main Layout: Request + Response */}
      <Row gutter={0} style={{ flex: 1, overflow: 'hidden' }}>
        {/* Left: API List (optional for project-scoped) */}
        <Col span={6} style={{ height: '100%', paddingRight: 8, display: 'flex', flexDirection: 'column' }}>
          <Card
            title="APIs"
            size="small"
            style={{ flex: 1, overflow: 'auto' }}
            bodyStyle={{ padding: 4 }}
          >
            {endpoints.length > 0 ? (
              <List
                size="small"
                dataSource={endpoints}
                renderItem={(ep: any) => (
                  <List.Item
                    key={ep._id}
                    onClick={() => handleSelectEndpoint(ep._id)}
                    style={{
                      cursor: 'pointer',
                      padding: '4px 8px',
                      background: selectedEndpointId === ep._id ? '#e6f4ff' : undefined,
                      borderRadius: 4,
                    }}
                  >
                    <Tag
                      color={['GET', 'POST', 'PUT', 'DELETE'].indexOf(ep.method) >= 0
                        ? { GET: '#61affe', POST: '#49cc90', PUT: '#fca130', DELETE: '#f93e3e' }[ep.method] || 'default'
                        : 'default'}
                      style={{ fontSize: 11, marginRight: 8 }}
                    >
                      {ep.method}
                    </Tag>
                    <Typography.Text ellipsis style={{ fontSize: 12 }}>
                      {ep.path || ep.name}
                    </Typography.Text>
                  </List.Item>
                )}
              />
            ) : (
              <Typography.Text type="secondary" style={{ display: 'block', padding: 16, fontSize: 12 }}>
                No APIs yet. Create endpoints in the project first.
              </Typography.Text>
            )}
          </Card>
        </Col>

        {/* Right: Request + Response */}
        <Col span={18} style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
          {/* Request Builder */}
          <Card
            size="small"
            style={{ marginBottom: 8, flex: 'none' }}
            bodyStyle={{ padding: '8px 16px' }}
          >
            <RequestBuilder
              config={config}
              onChange={setConfig}
              onSend={handleSend}
              loading={loading}
              onShowHistory={() => setHistoryVisible(true)}
            />
          </Card>

          {/* Response Panel */}
          <Card
            size="small"
            title="Response"
            style={{ flex: 1, overflow: 'auto' }}
            bodyStyle={{ padding: 0 }}
          >
            <ResponsePanel response={response} loading={loading} error={error} />
          </Card>

          {/* Test Results & Script Logs */}
          {(testResults.length > 0 || scriptLogs.length > 0) && (
            <Card
              size="small"
              title={
                <Space>
                  <span>Tests & Logs</span>
                  {testResults.length > 0 && (
                    <Tag color={testResults.every((t) => t.passed) ? 'success' : 'error'}>
                      {testResults.filter((t) => t.passed).length}/{testResults.length} passed
                    </Tag>
                  )}
                </Space>
              }
              style={{ marginTop: 8, maxHeight: 200, overflow: 'auto' }}
              bodyStyle={{ padding: '8px 16px' }}
            >
              {/* Test Results */}
              {testResults.map((t, i) => (
                <div key={i} style={{ marginBottom: 4, fontSize: 12 }}>
                  <Tag color={t.passed ? 'success' : 'error'} style={{ fontSize: 10 }}>
                    {t.passed ? 'PASS' : 'FAIL'}
                  </Tag>
                  <span>{t.name}</span>
                  {!t.passed && t.error && (
                    <Typography.Text type="danger" style={{ marginLeft: 8, fontSize: 11 }}>
                      {t.error}
                    </Typography.Text>
                  )}
                </div>
              ))}

              {/* Script Logs */}
              {scriptLogs.length > 0 && (
                <div style={{
                  marginTop: testResults.length > 0 ? 8 : 0,
                  background: '#f5f5f5',
                  borderRadius: 4,
                  padding: '4px 8px',
                  maxHeight: 100,
                  overflow: 'auto',
                }}>
                  {scriptLogs.map((log, i) => (
                    <div key={i} style={{ fontSize: 11, fontFamily: 'monospace', color: '#666' }}>
                      {log}
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}
        </Col>
      </Row>

      {/* History Drawer */}
      <Drawer
        title={
          <Space>
            <HistoryOutlined />
            Request History
            <Segmented
              size="small"
              value={pinnedOnly ? 'pinned' : 'all'}
              onChange={(v) => setPinnedOnly(v === 'pinned')}
              options={[
                { label: 'All', value: 'all' },
                { label: 'Pinned', value: 'pinned' },
              ]}
            />
          </Space>
        }
        placement="right"
        width={420}
        open={historyVisible}
        onClose={() => setHistoryVisible(false)}
        extra={
          <Popconfirm
            title="Clear all history for this project?"
            onConfirm={handleClearAll}
          >
            <Button size="small" danger icon={<ClearOutlined />}>
              Clear All
            </Button>
          </Popconfirm>
        }
      >
        <List
          loading={false}
          dataSource={historyData?.items || []}
          renderItem={(item: any) => (
            <List.Item
              key={item._id}
              actions={[
                <Tooltip title="Replay">
                  <Button type="text" size="small" icon={<ReloadOutlined />} onClick={() => handleReplay(item)} />
                </Tooltip>,
                <Tooltip title={item.isPinned ? 'Unpin' : 'Pin'}>
                  <Button
                    type="text"
                    size="small"
                    icon={item.isPinned ? <StarFilled style={{ color: '#fca130' }} /> : <StarOutlined />}
                    onClick={() => handleTogglePin(item._id, item.isPinned)}
                  />
                </Tooltip>,
                <Tooltip title="Delete">
                  <Button type="text" size="small" danger icon={<DeleteOutlined />} onClick={() => handleDeleteHistory(item._id)} />
                </Tooltip>,
              ]}
            >
              <List.Item.Meta
                title={
                  <Space>
                    <Tag
                      color={item.error ? 'error' : (item.statusCode >= 400 ? 'orange' : 'success')}
                      style={{ fontSize: 10 }}
                    >
                      {item.error ? 'ERR' : item.statusCode}
                    </Tag>
                    <Tag
                      color={['GET', 'POST', 'PUT', 'DELETE'].indexOf(item.method) >= 0
                        ? { GET: '#61affe', POST: '#49cc90', PUT: '#fca130', DELETE: '#f93e3e' }[item.method] || 'default'
                        : 'default'}
                    >
                      {item.method}
                    </Tag>
                    <Typography.Text ellipsis style={{ maxWidth: 180, fontSize: 12 }}>
                      {item.url?.substring(0, 50)}
                    </Typography.Text>
                  </Space>
                }
                description={
                  <Space>
                    <Typography.Text type="secondary" style={{ fontSize: 11 }}>
                      {item.duration ? `${item.duration}ms` : ''}
                    </Typography.Text>
                    <Typography.Text type="secondary" style={{ fontSize: 11 }}>
                      {dayjs(item.startedAt).format('MM-DD HH:mm:ss')}
                    </Typography.Text>
                    {item.note && (
                      <Typography.Text type="secondary" style={{ fontSize: 11 }}>
                        {item.note}
                      </Typography.Text>
                    )}
                  </Space>
                }
              />
            </List.Item>
          )}
          locale={{ emptyText: 'No request history yet' }}
        />
      </Drawer>
    </div>
  );
};

export default RequestDebugPage;
