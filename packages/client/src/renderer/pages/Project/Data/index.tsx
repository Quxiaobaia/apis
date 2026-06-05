/**
 * Project Data page - Import/export project data
 */
import React from 'react';
import { Card, Typography, Divider, Button, Upload, message } from 'antd';
import { UploadOutlined, DownloadOutlined } from '@ant-design/icons';
import { useParams } from 'react-router-dom';

const DataPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();

  const handleExport = () => {
    // Export all interfaces data as JSON
    window.open(`/api/open/project_interface_data?project_id=${id}`, '_blank');
  };

  return (
    <div style={{ padding: 24, maxWidth: 600 }}>
      <Card title="数据管理">
        <Typography.Paragraph>
          您可以导出项目的接口数据为 JSON 文件，或导入 JSON 格式的接口数据。
        </Typography.Paragraph>

        <Divider />

        <div style={{ marginBottom: 16 }}>
          <Typography.Text strong>导出数据</Typography.Text>
          <div style={{ marginTop: 8 }}>
            <Button icon={<DownloadOutlined />} onClick={handleExport}>
              导出为 JSON
            </Button>
          </div>
        </div>

        <Divider />

        <div>
          <Typography.Text strong>导入数据</Typography.Text>
          <div style={{ marginTop: 8 }}>
            <Upload
              accept=".json"
              showUploadList={false}
              beforeUpload={(file) => {
                const reader = new FileReader();
                reader.onload = (e) => {
                  try {
                    const json = JSON.parse(e.target?.result as string);
                    message.success(`文件读取成功，包含 ${json.apis?.length || 0} 个接口`);
                    // Import logic will be added
                  } catch {
                    message.error('无效的 JSON 文件');
                  }
                };
                reader.readAsText(file);
                return false;
              }}
            >
              <Button icon={<UploadOutlined />}>导入 JSON</Button>
            </Upload>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default DataPage;
