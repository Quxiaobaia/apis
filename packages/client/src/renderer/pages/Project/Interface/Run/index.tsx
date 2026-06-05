/**
 * Postman-style API request runner using Electron IPC
 */
import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import {
  Button,
  Input,
  Select,
  Tabs,
  Table,
  Space,
  Card,
  Tag,
  Typography,
  message,
  Spin,
} from 'antd';
import { SendOutlined, SaveOutlined } from '@ant-design/icons';
import { useInterfaceStore } from '../../../../stores/interface';
import { METHOD_COLOR } from '../../../../types/constants';
import MonacoEditor from '../../../../components/MonacoEditor';

type BodyType = 'json' | 'form-data' | 'x-www-form-urlencoded' | 'xml' | 'raw';

const HTTP_METHODS = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD', 'OPTIONS'];

interface KeyVal {
  key: string;
  value: string;
  enabled: boolean;
}

const RunPage: React.FC = () => {
  const { id, actionId } = useParams<{ id: string; actionId: string }>();
  const { curdata, fetchInterfaceData } = useInterfaceStore();
  const data = curdata as Record<string, unknown>;

  const [method, setMethod] = useState('GET');
  const [url, setUrl] = useState('');
  const [queryParams, setQueryParams] = useState<KeyVal[]>([]);
  const [headers, setHeaders] = useState<KeyVal[]>([]);
  const [bodyType, setBodyType] = useState<BodyType>('json');
  const [hasBody, setHasBody] = useState(true);
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);
  const [response, setResponse] = useState<{
    statusCode: number;
    headers: Record<string, string | string[]>;
    body: string;
    contentType: string;
    duration: number;
  } | null>(null);

  useEffect(() => {
    if (actionId) {
      fetchInterfaceData(Number(actionId));
    }
  }, [actionId, fetchInterfaceData]);

  useEffect(() => {
    if (data && data._id) {
      setMethod((data.method as string) || 'GET');
      setUrl((data.path as string) || '');
      setBody((data.req_body_other as string) || '');
    }
  }, [data]);

  const getFullUrl = () => {
    // Use project env base URL if available
    return url;
  };

  const handleSend = async () => {
    setSending(true);
    const startTime = Date.now();
    try {
      const res = await window.api.sendRequest({
        method,
        url: getFullUrl(),
        headers: Object.fromEntries(headers.filter((h) => h.enabled !== false).map((h) => [h.key, h.value])),
        queryParams: Object.fromEntries(queryParams.filter((q) => q.enabled !== false).map((q) => [q.key, q.value])),
        body: hasBody ? body : undefined,
        bodyType: hasBody ? bodyType : undefined,
      });

      if (res.success && res.data) {
        setResponse({
          statusCode: res.data.statusCode,
          headers: res.data.headers,
          body: res.data.body,
          contentType: res.data.contentType,
          duration: Date.now() - startTime,
        });
      } else {
        message.error(res.error?.message || '请求失败');
      }
    } catch (err: unknown) {
      message.error((err as Error)?.message || '请求失败');
    } finally {
      setSending(false);
    }
  };

  const handleParamChange = (index: number, field: 'key' | 'value', val: string) => {
    setQueryParams((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: val };
      return next;
    });
  };

  const handleHeaderChange = (index: number, field: 'key' | 'value', val: string) => {
    setHeaders((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: val };
      return next;
    });
  };

  return (
    <div style={{ padding: 24, height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Request Bar */}
      <Card size="small" style={{ marginBottom: 12 }}>
        <Space style={{ width: '100%' }} direction="vertical" size={8}>
          <Space>
            <Select value={method} onChange={setMethod} style={{ width: 110 }}>
              {HTTP_METHODS.map((m) => (
                <Select.Option key={m} value={m}>
                  <Tag color={METHOD_COLOR[m]}>{m}</Tag>
                </Select.Option>
              ))}
            </Select>
            <Input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="输入请求 URL"
              style={{ width: 500, fontFamily: 'monospace' }}
            />
            <Button type="primary" icon={<SendOutlined />} onClick={handleSend} loading={sending}>
              发送
            </Button>
            <Button icon={<SaveOutlined />}>保存</Button>
          </Space>
        </Space>
      </Card>

      {/* Params / Headers / Body Tabs */}
      <Card size="small" style={{ marginBottom: 12 }}>
        <Tabs
          items={[
            {
              key: 'query',
              label: 'Query',
              children: (
                <div>
                  {queryParams.map((p, i) => (
                    <Space key={i} style={{ marginBottom: 8 }}>
                      <Input
                        placeholder="key"
                        value={p.key}
                        onChange={(e) => handleParamChange(i, 'key', e.target.value)}
                        style={{ width: 200 }}
                      />
                      <Input
                        placeholder="value"
                        value={p.value}
                        onChange={(e) => handleParamChange(i, 'value', e.target.value)}
                        style={{ width: 300 }}
                      />
                      <Button
                        size="small"
                        danger
                        onClick={() =>
                          setQueryParams((prev) => prev.filter((_, j) => j !== i))
                        }
                      >
                        -
                      </Button>
                    </Space>
                  ))}
                  <Button
                    size="small"
                    onClick={() =>
                      setQueryParams((prev) => [...prev, { key: '', value: '', enabled: true }])
                    }
                  >
                    + 添加参数
                  </Button>
                </div>
              ),
            },
            {
              key: 'headers',
              label: 'Headers',
              children: (
                <div>
                  {headers.map((h, i) => (
                    <Space key={i} style={{ marginBottom: 8 }}>
                      <Input
                        placeholder="key"
                        value={h.key}
                        onChange={(e) => handleHeaderChange(i, 'key', e.target.value)}
                        style={{ width: 200 }}
                      />
                      <Input
                        placeholder="value"
                        value={h.value}
                        onChange={(e) => handleHeaderChange(i, 'value', e.target.value)}
                        style={{ width: 300 }}
                      />
                      <Button
                        size="small"
                        danger
                        onClick={() =>
                          setHeaders((prev) => prev.filter((_, j) => j !== i))
                        }
                      >
                        -
                      </Button>
                    </Space>
                  ))}
                  <Button
                    size="small"
                    onClick={() =>
                      setHeaders((prev) => [...prev, { key: '', value: '', enabled: true }])
                    }
                  >
                    + 添加 Header
                  </Button>
                </div>
              ),
            },
            {
              key: 'body',
              label: 'Body',
              children: (
                <div>
                  <Select
                    value={hasBody ? bodyType : 'none'}
                    onChange={(val) => {
                      if (val === 'none') {
                        setHasBody(false);
                      } else {
                        setHasBody(true);
                        setBodyType(val as BodyType);
                      }
                    }}
                    style={{ width: 150, marginBottom: 8 }}
                  >
                    <Select.Option value="json">JSON</Select.Option>
                    <Select.Option value="form-data">Form Data</Select.Option>
                    <Select.Option value="x-www-form-urlencoded">x-www-form-urlencoded</Select.Option>
                    <Select.Option value="raw">Raw</Select.Option>
                    <Select.Option value="none">None</Select.Option>
                  </Select>
                  {hasBody && (
                    <MonacoEditor
                      language={bodyType === 'json' ? 'json' : 'text'}
                      value={body}
                      onChange={(val) => setBody(val || '')}
                      height="200px"
                    />
                  )}
                </div>
              ),
            },
          ]}
        />
      </Card>

      {/* Response */}
      {sending && (
        <Card size="small">
          <div style={{ textAlign: 'center', padding: 20 }}>
            <Spin /> 请求发送中...
          </div>
        </Card>
      )}

      {response && (
        <Card
          size="small"
          title={
            <Space>
              <Typography.Text strong>Response</Typography.Text>
              <Tag color={response.statusCode < 400 ? 'green' : 'red'}>
                {response.statusCode}
              </Tag>
              <Typography.Text type="secondary">
                {response.duration}ms
              </Typography.Text>
            </Space>
          }
          style={{ flex: 1 }}
        >
          <Tabs
            items={[
              {
                key: 'body',
                label: 'Body',
                children: (
                  <MonacoEditor
                    language={
                      response.contentType?.includes('json') ? 'json' : 'text'
                    }
                    value={(() => {
                      try {
                        return JSON.stringify(JSON.parse(response.body), null, 2);
                      } catch {
                        return response.body;
                      }
                    })()}
                    readOnly
                    height="400px"
                  />
                ),
              },
              {
                key: 'headers',
                label: 'Headers',
                children: (
                  <Table
                    dataSource={Object.entries(response.headers).map(([key, val]) => ({
                      key,
                      value: Array.isArray(val) ? val.join(', ') : val,
                    }))}
                    columns={[
                      { title: 'Key', dataIndex: 'key', key: 'key' },
                      { title: 'Value', dataIndex: 'value', key: 'value' },
                    ]}
                    pagination={false}
                    size="small"
                  />
                ),
              },
            ]}
          />
        </Card>
      )}
    </div>
  );
};

export default RunPage;
