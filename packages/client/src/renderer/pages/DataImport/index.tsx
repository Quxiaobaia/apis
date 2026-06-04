import React, { useState } from 'react';
import { Button, Card, Input, Upload, Select, Space, message, Table, Tabs, Alert } from 'antd';
import { ImportOutlined, UploadOutlined, CodeOutlined, FileTextOutlined } from '@ant-design/icons';
import { useParams } from 'react-router-dom';
import type { TabsProps } from 'antd';

const { TextArea } = Input;

export default function DataImportPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const [importing, setImporting] = useState(false);
  const [openapiText, setOpenapiText] = useState('');
  const [postmanText, setPostmanText] = useState('');
  const [curlText, setCurlText] = useState('');
  const [results, setResults] = useState<Array<Record<string, unknown>>>([]);

  async function importData(type: string, data: unknown) {
    setImporting(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(
        `http://localhost:3000/api/projects/${projectId}/data/import/${type}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(data),
        }
      );
      const result = await res.json();
      if (result.success) {
        message.success(`Imported ${result.imported} endpoint(s) ${result.skipped > 0 ? `(${result.skipped} skipped)` : ''}`);
      } else {
        message.error('Import failed');
      }
      setResults(prev => [{ type, ...result }, ...prev]);
    } catch (err: unknown) {
      const error = err instanceof Error ? err : new Error(String(err));
      message.error(error.message);
    } finally {
      setImporting(false);
    }
  }

  async function handleOpenApiImport() {
    try {
      const spec = JSON.parse(openapiText);
      await importData('openapi', { spec });
    } catch {
      message.error('Invalid JSON format');
    }
  }

  async function handlePostmanImport() {
    try {
      const collection = JSON.parse(postmanText);
      await importData('postman', { collection });
    } catch {
      message.error('Invalid JSON format');
    }
  }

  async function handleCurlImport() {
    if (!curlText.trim()) {
      message.error('Please enter a cURL command');
      return;
    }
    await importData('curl', { curl: curlText.trim() });
    setCurlText('');
  }

  const tabItems: TabsProps['items'] = [
    {
      key: 'openapi',
      label: <><CodeOutlined /> OpenAPI/Swagger</>,
      children: (
        <Card>
          <p>Paste your OpenAPI/Swagger JSON specification:</p>
          <TextArea
            rows={12}
            value={openapiText}
            onChange={e => setOpenapiText(e.target.value)}
            placeholder='{"openapi": "3.0.0", "info": {...}, "paths": {...}}'
          />
          <Button
            type="primary"
            icon={<ImportOutlined />}
            onClick={handleOpenApiImport}
            loading={importing}
            style={{ marginTop: 12 }}
          >
            Import
          </Button>
        </Card>
      ),
    },
    {
      key: 'postman',
      label: <><FileTextOutlined /> Postman</>,
      children: (
        <Card>
          <p>Paste your Postman Collection v2.1 JSON:</p>
          <TextArea
            rows={12}
            value={postmanText}
            onChange={e => setPostmanText(e.target.value)}
            placeholder='{"info": {...}, "item": [...]}'
          />
          <Button
            type="primary"
            icon={<ImportOutlined />}
            onClick={handlePostmanImport}
            loading={importing}
            style={{ marginTop: 12 }}
          >
            Import
          </Button>
        </Card>
      ),
    },
    {
      key: 'curl',
      label: 'cURL',
      children: (
        <Card>
          <p>Paste a cURL command:</p>
          <TextArea
            rows={4}
            value={curlText}
            onChange={e => setCurlText(e.target.value)}
            placeholder='curl -X POST https://api.example.com/users -H "Content-Type: application/json" -d {"name":"John"}'
          />
          <Button
            type="primary"
            icon={<ImportOutlined />}
            onClick={handleCurlImport}
            loading={importing}
            style={{ marginTop: 12 }}
          >
            Import
          </Button>
        </Card>
      ),
    },
  ];

  const resultColumns = [
    { title: 'Type', dataIndex: 'type', width: 100 },
    { title: 'Imported', dataIndex: 'imported', width: 80 },
    { title: 'Skipped', dataIndex: 'skipped', width: 80 },
    {
      title: 'Endpoints',
      dataIndex: 'endpoints',
      render: (eps: Array<{ name: string; method: string; path: string }>) =>
        eps?.map(e => (
          <div key={e.name}>{e.method} {e.path}</div>
        )),
    },
    {
      title: 'Errors',
      dataIndex: 'errors',
      render: (errors: string[]) =>
        errors?.map((err, i) => <div key={i} style={{ color: 'red' }}>{err}</div>),
    },
  ];

  return (
    <div style={{ padding: 24 }}>
      <Card title={<><ImportOutlined /> Data Import</>}>
        <Tabs items={tabItems} />
      </Card>

      {results.length > 0 && (
        <Card title="Import Results" style={{ marginTop: 16 }}>
          <Table
            rowKey={(_, i) => String(i)}
            columns={resultColumns}
            dataSource={results}
            pagination={false}
            size="small"
          />
        </Card>
      )}
    </div>
  );
}
