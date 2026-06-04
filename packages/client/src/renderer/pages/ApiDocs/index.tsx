import React, { useState } from 'react';
import { Button, Card, Space, message, Segmented } from 'antd';
import { FileTextOutlined, DownloadOutlined, CodeOutlined } from '@ant-design/icons';
import { useParams } from 'react-router-dom';

export default function ApiDocsPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const [loading, setLoading] = useState<string | null>(null);

  async function downloadFile(format: string) {
    setLoading(format);
    try {
      const token = localStorage.getItem('token');
      const endpoint = format === 'markdown'
        ? `http://localhost:3000/api/projects/${projectId}/docs/markdown`
        : `http://localhost:3000/api/projects/${projectId}/docs/openapi/download`;
      
      const res = await fetch(endpoint, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) throw new Error('Download failed');

      const blob = await res.blob();
      const ext = format === 'markdown' ? 'md' : 'json';
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `api-docs.${ext}`;
      a.click();
      URL.revokeObjectURL(url);
      message.success(`${format.toUpperCase()} document downloaded`);
    } catch (err: unknown) {
      const error = err instanceof Error ? err : new Error(String(err));
      message.error(error.message);
    } finally {
      setLoading(null);
    }
  }

  async function previewOpenApi() {
    setLoading('preview');
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(
        `http://localhost:3000/api/projects/${projectId}/docs/openapi`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (!res.ok) throw new Error('Fetch failed');
      const data = await res.json();
      
      const w = window.open('', '_blank')!;
      w.document.write(`
        <html><head><title>OpenAPI Preview</title>
        <style>body{font-family:monospace;padding:20px;background:#1e1e1e;color:#d4d4d4}
        pre{white-space:pre-wrap;word-wrap:break-word}</style></head>
        <body><pre>${JSON.stringify(data, null, 2)}</pre></body></html>
      `);
    } catch (err: unknown) {
      const error = err instanceof Error ? err : new Error(String(err));
      message.error(error.message);
    } finally {
      setLoading(null);
    }
  }

  return (
    <div style={{ padding: 24 }}>
      <Card title={<><FileTextOutlined /> API Documentation Export</>}>
        <Space direction="vertical" size="large" style={{ width: '100%' }}>
          <Card size="small" title="OpenAPI / Swagger 3.0">
            <p>Export as OpenAPI 3.0 specification, compatible with Swagger UI, Postman, and other API tools.</p>
            <Space>
              <Button
                type="primary"
                icon={<CodeOutlined />}
                onClick={previewOpenApi}
                loading={loading === 'preview'}
              >
                Preview
              </Button>
              <Button
                icon={<DownloadOutlined />}
                onClick={() => downloadFile('openapi')}
                loading={loading === 'openapi'}
              >
                Download JSON
              </Button>
            </Space>
          </Card>

          <Card size="small" title="Markdown">
            <p>Export as a well-formatted Markdown document for documentation sites like GitHub, GitBook, etc.</p>
            <Button
              icon={<DownloadOutlined />}
              onClick={() => downloadFile('markdown')}
              loading={loading === 'markdown'}
            >
              Download Markdown
            </Button>
          </Card>
        </Space>
      </Card>
    </div>
  );
}
