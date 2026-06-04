/**
 * RequestBuilder - 接口调试请求构造器
 * URL / Method / Headers / Params / Body / Auth tabs
 */
import React, { useState, useCallback } from 'react';
import {
  Input,
  Select,
  Button,
  Tabs,
  Table,
  Space,
  Typography,
  Tooltip,
  message,
  Switch,
} from 'antd';
import {
  SendOutlined,
  PlusOutlined,
  DeleteOutlined,
  SaveOutlined,
  HistoryOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import MonacoEditor from '@monaco-editor/react';

// ─── 类型 ───────────────────────────────────
export interface KeyValuePair {
  key: string;
  value: string;
  enabled: boolean;
}

export interface RequestBuilderConfig {
  method: string;
  url: string;
  headers: KeyValuePair[];
  queryParams: KeyValuePair[];
  body: string;
  bodyType: 'json' | 'form-data' | 'x-www-form-urlencoded' | 'xml' | 'raw' | 'binary';
  formData: KeyValuePair[];
  authType: 'none' | 'bearer' | 'basic' | 'api-key';
  authValue: string;
  preScript: string;
  postScript: string;
  proxyEnabled: boolean;
  proxyUrl: string;
  timeout: number;
}

interface RequestBuilderProps {
  config: RequestBuilderConfig;
  onChange: (config: RequestBuilderConfig) => void;
  onSend: () => void;
  loading?: boolean;
  onSave?: () => void;
  onShowHistory?: () => void;
}

// ─── HTTP Method 列表 ──────────────────────
const HTTP_METHODS = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD', 'OPTIONS'];
const METHOD_COLORS: Record<string, string> = {
  GET: '#61affe',
  POST: '#49cc90',
  PUT: '#fca130',
  DELETE: '#f93e3e',
  PATCH: '#50e3c2',
  HEAD: '#9012fe',
  OPTIONS: '#0d5aa7',
};

// ─── 表格编辑器 ─────────────────────────────
const KeyValueTable: React.FC<{
  value: KeyValuePair[];
  onChange: (items: KeyValuePair[]) => void;
  placeholder?: string;
}> = ({ value, onChange, placeholder }) => {
  const columns: ColumnsType<KeyValuePair> = [
    {
      title: 'Enabled',
      dataIndex: 'enabled',
      width: 70,
      render: (enabled: boolean, _, index) => (
        <input
          type="checkbox"
          checked={enabled}
          onChange={(e) => {
            const items = [...value];
            items[index] = { ...items[index], enabled: e.target.checked };
            onChange(items);
          }}
        />
      ),
    },
    {
      title: 'Key',
      dataIndex: 'key',
      render: (k: string, _, index) => (
        <Input
          size="small"
          variant="borderless"
          placeholder="Key"
          value={k}
          onChange={(e) => {
            const items = [...value];
            items[index] = { ...items[index], key: e.target.value };
            onChange(items);
          }}
        />
      ),
    },
    {
      title: 'Value',
      dataIndex: 'value',
      render: (v: string, _, index) => (
        <Input
          size="small"
          variant="borderless"
          placeholder={placeholder || 'Value'}
          value={v}
          onChange={(e) => {
            const items = [...value];
            items[index] = { ...items[index], value: e.target.value };
            onChange(items);
          }}
        />
      ),
    },
    {
      title: '',
      width: 40,
      render: (_, __, index) => (
        <Button
          type="text"
          size="small"
          icon={<DeleteOutlined />}
          danger
          onClick={() => {
            onChange(value.filter((_, i) => i !== index));
          }}
        />
      ),
    },
  ];

  return (
    <div>
      <Table
        dataSource={value.map((item, i) => ({ ...item, _key: i }))}
        columns={columns}
        rowKey="_key"
        size="small"
        pagination={false}
        showHeader={false}
        locale={{ emptyText: 'No items' }}
      />
      <Button
        type="dashed"
        size="small"
        icon={<PlusOutlined />}
        block
        style={{ marginTop: 4 }}
        onClick={() => onChange([...value, { key: '', value: '', enabled: true }])}
      >
        Add
      </Button>
    </div>
  );
};

// ─── 主组件 ─────────────────────────────────
const RequestBuilder: React.FC<RequestBuilderProps> = ({
  config,
  onChange,
  onSend,
  loading = false,
  onSave,
  onShowHistory,
}) => {
  const [bodyValue, setBodyValue] = useState(config.body || '{\n  \n}');

  const update = useCallback(
    (partial: Partial<RequestBuilderConfig>) => {
      onChange({ ...config, ...partial });
    },
    [config, onChange]
  );

  const handleSend = () => {
    // 如果是 JSON body，使用 editor 中的最新内容
    if (config.bodyType === 'json' || config.bodyType === 'xml' || config.bodyType === 'raw') {
      update({ body: bodyValue });
    }
    onSend();
  };

  // 快捷键 Ctrl+Enter 发送
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.ctrlKey && e.key === 'Enter') {
      handleSend();
    }
  };

  const tabItems = [
    {
      key: 'params',
      label: 'Params',
      children: (
        <KeyValueTable
          value={config.queryParams}
          onChange={(items) => update({ queryParams: items })}
          placeholder="Value"
        />
      ),
    },
    {
      key: 'headers',
      label: `Headers (${config.headers.filter((h) => h.enabled).length})`,
      children: (
        <KeyValueTable
          value={config.headers}
          onChange={(items) => update({ headers: items })}
          placeholder="Value"
        />
      ),
    },
    {
      key: 'body',
      label: 'Body',
      children: <RequestBodyEditor config={config} update={update} bodyValue={bodyValue} setBodyValue={setBodyValue} />,
    },
    {
      key: 'auth',
      label: 'Auth',
      children: <AuthEditor config={config} update={update} />,
    },
    {
      key: 'pre',
      label: 'Pre-request',
      children: (
        <div>
          <Typography.Text type="secondary" style={{ display: 'block', marginBottom: 8 }}>
            Script executed before sending the request
          </Typography.Text>
          <div style={{ border: '1px solid #d9d9d9', borderRadius: 6, overflow: 'hidden' }}>
            <MonacoEditor
              height="200px"
              language="javascript"
              theme="vs-dark"
              value={config.preScript || '// Pre-request script\n'}
              onChange={(v) => update({ preScript: v || '' })}
              options={{ minimap: { enabled: false }, lineNumbers: 'on', scrollBeyondLastLine: false }}
            />
          </div>
        </div>
      ),
    },
    {
      key: 'tests',
      label: 'Tests',
      children: (
        <div>
          <Typography.Text type="secondary" style={{ display: 'block', marginBottom: 8 }}>
            Assertions after receiving the response
          </Typography.Text>
          <div style={{ border: '1px solid #d9d9d9', borderRadius: 6, overflow: 'hidden' }}>
            <MonacoEditor
              height="200px"
              language="javascript"
              theme="vs-dark"
              value={config.postScript || '// Test script\npm.test("Status is 200", () => {\n  pm.response.to.have.status(200);\n});\n'}
              onChange={(v) => update({ postScript: v || '' })}
              options={{ minimap: { enabled: false }, lineNumbers: 'on', scrollBeyondLastLine: false }}
            />
          </div>
        </div>
      ),
    },
    {
      key: 'settings',
      label: 'Settings',
      children: <SettingsEditor config={config} update={update} />,
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* URL Bar */}
      <div style={{ display: 'flex', gap: 0, marginBottom: 8 }} onKeyDown={handleKeyDown}>
        <Select
          value={config.method}
          onChange={(method) => update({ method })}
          style={{ width: 130, borderRadius: '6px 0 0 6px' }}
          size="large"
          options={HTTP_METHODS.map((m) => ({
            value: m,
            label: <span style={{ color: METHOD_COLORS[m], fontWeight: 600 }}>{m}</span>,
          }))}
        />
        <Input
          size="large"
          placeholder="https://api.example.com/endpoint"
          value={config.url}
          onChange={(e) => update({ url: e.target.value })}
          style={{ borderRadius: 0, flex: 1, fontFamily: 'monospace', fontSize: 14 }}
          addonAfter={null}
        />
        <Button
          type="primary"
          size="large"
          icon={<SendOutlined />}
          loading={loading}
          onClick={handleSend}
          style={{
            borderRadius: '0 6px 6px 0',
            minWidth: 100,
            fontWeight: 600,
          }}
        >
          Send
        </Button>

        <Space style={{ marginLeft: 8 }}>
          {onSave && (
            <Tooltip title="Save to history">
              <Button icon={<SaveOutlined />} onClick={onSave} />
            </Tooltip>
          )}
          {onShowHistory && (
            <Tooltip title="Request history">
              <Button icon={<HistoryOutlined />} onClick={onShowHistory} />
            </Tooltip>
          )}
        </Space>
      </div>

      {/* Tabs */}
      <Tabs items={tabItems} style={{ flex: 1 }} />
    </div>
  );
};

// ─── Body Editor 子组件 ─────────────────────
const BodyEditorTypes = ['json', 'form-data', 'x-www-form-urlencoded', 'xml', 'raw', 'binary'] as const;

const RequestBodyEditor: React.FC<{
  config: RequestBuilderConfig;
  update: (partial: Partial<RequestBuilderConfig>) => void;
  bodyValue: string;
  setBodyValue: (v: string) => void;
}> = ({ config, update, bodyValue, setBodyValue }) => {
  const editorLanguages: Record<string, string> = {
    json: 'json',
    xml: 'xml',
    raw: 'plaintext',
  };

  return (
    <div>
      <Tabs
        activeKey={config.bodyType}
        onChange={(key) => update({ bodyType: key as any })}
        tabBarStyle={{ marginBottom: 0 }}
        items={BodyEditorTypes.map((type) => ({
          key: type,
          label: type,
        }))}
      />
      <div style={{ border: '1px solid #d9d9d9', borderTop: 'none', borderRadius: '0 0 6px 6px', overflow: 'hidden' }}>
        {(config.bodyType === 'json' || config.bodyType === 'xml' || config.bodyType === 'raw') ? (
          <MonacoEditor
            height="220px"
            language={editorLanguages[config.bodyType] || 'plaintext'}
            theme="vs-dark"
            value={bodyValue}
            onChange={(v) => setBodyValue(v || '')}
            options={{
              minimap: { enabled: false },
              lineNumbers: 'on',
              scrollBeyondLastLine: false,
              tabSize: 2,
            }}
          />
        ) : config.bodyType === 'form-data' ? (
          <div style={{ padding: 4 }}>
            <KeyValueTable
              value={config.formData}
              onChange={(items) => update({ formData: items })}
              placeholder="Value (or select file)"
            />
          </div>
        ) : config.bodyType === 'x-www-form-urlencoded' ? (
          <div style={{ padding: 4 }}>
            <KeyValueTable
              value={config.queryParams}
              onChange={(items) => update({ queryParams: items })}
            />
          </div>
        ) : (
          <div style={{ padding: 16, textAlign: 'center' }}>
            <Typography.Text type="secondary">
              Binary upload will be supported in next version
            </Typography.Text>
          </div>
        )}
      </div>
    </div>
  );
};

// ─── Auth Editor 子组件 ─────────────────────
const AuthEditor: React.FC<{
  config: RequestBuilderConfig;
  update: (partial: Partial<RequestBuilderConfig>) => void;
}> = ({ config, update }) => (
  <div>
    <Select
      value={config.authType}
      onChange={(v) => update({ authType: v, authValue: '' })}
      style={{ width: 200, marginBottom: 16 }}
      options={[
        { value: 'none', label: 'No Auth' },
        { value: 'bearer', label: 'Bearer Token' },
        { value: 'basic', label: 'Basic Auth' },
        { value: 'api-key', label: 'API Key' },
      ]}
    />
    {config.authType !== 'none' && (
      <Input.TextArea
        rows={3}
        placeholder={
          config.authType === 'bearer'
            ? 'Enter bearer token...'
            : config.authType === 'basic'
            ? 'username:password'
            : 'X-API-Key: your-key'
        }
        value={config.authValue}
        onChange={(e) => update({ authValue: e.target.value })}
      />
    )}
  </div>
);

// ─── Settings Editor 子组件 ─────────────────
const SettingsEditor: React.FC<{
  config: RequestBuilderConfig;
  update: (partial: Partial<RequestBuilderConfig>) => void;
}> = ({ config, update }) => (
  <div style={{ maxWidth: 500 }}>
    <Typography.Title level={5} style={{ marginBottom: 16 }}>
      Request Settings
    </Typography.Title>

    {/* Proxy */}
    <div style={{ marginBottom: 20 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
        <Space>
          <Typography.Text strong>Proxy</Typography.Text>
          <Switch
            checked={config.proxyEnabled}
            onChange={(v) => update({ proxyEnabled: v })}
            size="small"
          />
        </Space>
        <Typography.Text type="secondary" style={{ fontSize: 12 }}>
          {config.proxyEnabled ? 'Enabled' : 'Disabled'}
        </Typography.Text>
      </div>
      <Input
        placeholder="http://127.0.0.1:8888"
        value={config.proxyUrl}
        onChange={(e) => update({ proxyUrl: e.target.value })}
        disabled={!config.proxyEnabled}
        addonBefore="Proxy URL"
      />
      <Typography.Text type="secondary" style={{ fontSize: 11, display: 'block', marginTop: 4 }}>
        System proxy or custom proxy (e.g., http://127.0.0.1:8888)
      </Typography.Text>
    </div>

    {/* Timeout */}
    <div style={{ marginBottom: 20 }}>
      <Typography.Text strong style={{ display: 'block', marginBottom: 8 }}>
        Timeout (ms)
      </Typography.Text>
      <Input
        type="number"
        placeholder="30000"
        value={config.timeout}
        onChange={(e) => update({ timeout: parseInt(e.target.value) || 30000 })}
        addonAfter="ms"
        style={{ width: 200 }}
      />
    </div>
  </div>
);

export default RequestBuilder;
