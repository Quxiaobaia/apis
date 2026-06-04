/**
 * ResponsePanel - 接口调试响应展示
 * 状态码 / 耗时 / 响应头 / 响应体格式化（JSON/HTML/图片）
 */
import React, { useState, useMemo } from 'react';
import { Tabs, Table, Typography, Tag, Empty, Space, Spin, Tooltip } from 'antd';
import {
  CheckCircleOutlined,
  CloseCircleOutlined,
  ClockCircleOutlined,
  CopyOutlined,
  DownloadOutlined,
} from '@ant-design/icons';
import MonacoEditor from '@monaco-editor/react';

// ─── 类型 ───────────────────────────────────
export interface ResponseData {
  statusCode: number;
  statusMessage?: string;
  headers: Record<string, string | string[]>;
  body: string;
  bodyBase64?: string;
  contentType: string;
  contentLength: number;
  duration: number;
  size: number;
}

interface ResponsePanelProps {
  response?: ResponseData | null;
  loading?: boolean;
  error?: string | null;
}

// ─── 状态码颜色 ────────────────────────────
function getStatusColor(code: number): string {
  if (code >= 200 && code < 300) return '#49cc90';
  if (code >= 300 && code < 400) return '#fca130';
  if (code >= 400 && code < 500) return '#f93e3e';
  return '#f93e3e';
}

function getStatusIcon(code: number) {
  if (code >= 200 && code < 300) return <CheckCircleOutlined />;
  if (code >= 400) return <CloseCircleOutlined />;
  return null;
}

// ─── 格式化文件大小 ────────────────────────
function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

// ─── 响应体格式化 ──────────────────────────
function formatBody(body: string, contentType: string): {
  type: 'json' | 'html' | 'xml' | 'image' | 'text';
  formatted: string;
  hasImage: boolean;
} {
  if (!body) return { type: 'text', formatted: '', hasImage: false };

  if (contentType.includes('application/json') || (body.trim().startsWith('{') || body.trim().startsWith('['))) {
    try {
      return { type: 'json', formatted: JSON.stringify(JSON.parse(body), null, 2), hasImage: false };
    } catch {
      return { type: 'text', formatted: body, hasImage: false };
    }
  }

  if (contentType.includes('text/html')) {
    return { type: 'html', formatted: body, hasImage: false };
  }

  if (contentType.includes('xml') || contentType.includes('text/xml')) {
    return { type: 'xml', formatted: body, hasImage: false };
  }

  return { type: 'text', formatted: body, hasImage: false };
}

// ─── 主组件 ─────────────────────────────────
const ResponsePanel: React.FC<ResponsePanelProps> = ({ response, loading = false, error }) => {
  const [activeTab, setActiveTab] = useState('body');

  const bodyInfo = useMemo(() => {
    if (!response) return null;
    return {
      ...formatBody(response.body || '', response.contentType),
      hasImage: response.bodyBase64 && response.contentType?.includes('image/'),
      imageSrc: response.bodyBase64
        ? `data:${response.contentType};base64,${response.bodyBase64}`
        : null,
    };
  }, [response]);

  // 构建 Headers 表格数据
  const headerItems = useMemo(() => {
    if (!response?.headers) return [];
    return Object.entries(response.headers).map(([key, value]) => ({
      key,
      keyName: key,
      value: Array.isArray(value) ? value.join(', ') : String(value),
    }));
  }, [response?.headers]);

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 300 }}>
        <Spin tip="Sending request...">
          <div style={{ padding: 50 }} />
        </Spin>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 300 }}>
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description={
            <Typography.Text type="danger">
              <CloseCircleOutlined style={{ marginRight: 8 }} />
              {error}
            </Typography.Text>
          }
        />
      </div>
    );
  }

  if (!response) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 200 }}>
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description="Enter a URL and press Send to make a request"
        />
      </div>
    );
  }

  const tabItems = [
    {
      key: 'body',
      label: 'Body',
      children: (
        <ResponseBodyViewer bodyInfo={bodyInfo} />
      ),
    },
    {
      key: 'headers',
      label: `Headers (${headerItems.length})`,
      children: (
        <Table
          dataSource={headerItems}
          columns={[
            { title: 'Name', dataIndex: 'keyName', key: 'keyName', render: (v: string) => <Typography.Text code>{v}</Typography.Text> },
            { title: 'Value', dataIndex: 'value', key: 'value', render: (v: string) => <Typography.Text style={{ wordBreak: 'break-all' }}>{v}</Typography.Text> },
          ]}
          rowKey="key"
          size="small"
          pagination={false}
        />
      ),
    },
    {
      key: 'cookies',
      label: 'Cookies',
      children: (
        <Empty description="Cookie management will be added in next phase" />
      ),
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Status Bar */}
      <div
        style={{
          padding: '10px 16px',
          background: '#fafafa',
          borderBottom: '1px solid #f0f0f0',
          display: 'flex',
          alignItems: 'center',
          gap: 16,
          flexWrap: 'wrap',
        }}
      >
        <Space>
          <Tag
            color={getStatusColor(response.statusCode)}
            icon={getStatusIcon(response.statusCode)}
            style={{ fontSize: 14, padding: '2px 12px', fontWeight: 600 }}
          >
            {response.statusCode} {response.statusMessage}
          </Tag>
        </Space>

        <Space size="large">
          <Tooltip title="Response time">
            <span>
              <ClockCircleOutlined style={{ marginRight: 4 }} />
              <Typography.Text>{response.duration}ms</Typography.Text>
            </span>
          </Tooltip>

          <Tooltip title="Response size">
            <span>
              <Typography.Text type="secondary">{formatSize(response.size)}</Typography.Text>
            </span>
          </Tooltip>

          <Tooltip title="Copy response">
            <CopyOutlined
              style={{ cursor: 'pointer' }}
              onClick={() => {
                if (response.body) {
                  navigator.clipboard.writeText(response.body);
                }
              }}
            />
          </Tooltip>
        </Space>
      </div>

      {/* Content Tabs */}
      <div style={{ flex: 1, overflow: 'auto' }}>
        <Tabs activeKey={activeTab} onChange={setActiveTab} items={tabItems} style={{ padding: '0 16px' }} />
      </div>
    </div>
  );
};

// ─── 响应体渲染 ─────────────────────────────
const ResponseBodyViewer: React.FC<{
  bodyInfo: { type: string; formatted: string; hasImage: boolean; imageSrc: string | null } | null;
}> = ({ bodyInfo }) => {
  if (!bodyInfo) return <Empty description="No response body" />;

  if (bodyInfo.hasImage && bodyInfo.imageSrc) {
    return (
      <div>
        <img
          src={bodyInfo.imageSrc}
          alt="Response"
          style={{ maxWidth: '100%', maxHeight: 500, objectFit: 'contain', border: '1px solid #d9d9d9', borderRadius: 4 }}
        />
        <Typography.Text type="secondary" style={{ display: 'block', marginTop: 8, fontSize: 12 }}>
          Image response - right click to save
        </Typography.Text>
      </div>
    );
  }

  if (bodyInfo.type === 'json' || bodyInfo.type === 'xml') {
    return (
      <div style={{ border: '1px solid #d9d9d9', borderRadius: 6, overflow: 'hidden' }}>
        <MonacoEditor
          height="400px"
          language={bodyInfo.type}
          theme="vs-dark"
          value={bodyInfo.formatted || bodyInfo.formatted}
          options={{
            readOnly: true,
            minimap: { enabled: false },
            lineNumbers: 'on',
            scrollBeyondLastLine: false,
            wordWrap: 'on',
          }}
        />
      </div>
    );
  }

  if (bodyInfo.type === 'html') {
    return (
      <div style={{ border: '1px solid #d9d9d9', borderRadius: 6, overflow: 'hidden', minHeight: 300 }}>
        <iframe
          srcDoc={bodyInfo.formatted}
          style={{ width: '100%', height: 400, border: 'none' }}
          sandbox="allow-same-origin"
        />
      </div>
    );
  }

  return (
    <pre
      style={{
        whiteSpace: 'pre-wrap',
        wordBreak: 'break-all',
        fontFamily: 'monospace',
        fontSize: 13,
        padding: 16,
        background: '#f5f5f5',
        borderRadius: 6,
        maxHeight: 400,
        overflow: 'auto',
      }}
    >
      {bodyInfo.formatted}
    </pre>
  );
};

export default ResponsePanel;
