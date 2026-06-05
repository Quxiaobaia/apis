/**
 * InterfaceCaseContent - Individual test case detail with runner
 */
import React, { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, Descriptions, Tag, Button, Space, Typography } from 'antd';
import { ArrowLeftOutlined, PlayCircleOutlined } from '@ant-design/icons';
import { useInterfaceColStore } from '../../../../stores/interfaceCol';
import { METHOD_COLOR } from '../../../../types/constants';

const InterfaceCaseContent: React.FC = () => {
  const { id, actionId } = useParams<{ id: string; actionId: string }>();
  const navigate = useNavigate();
  const { currCase, fetchCaseData } = useInterfaceColStore();

  useEffect(() => {
    if (actionId) {
      fetchCaseData(Number(actionId));
    }
  }, [actionId, fetchCaseData]);

  if (!currCase) {
    return (
      <div style={{ padding: 40, textAlign: 'center', color: '#999' }}>
        加载中...
      </div>
    );
  }

  return (
    <div style={{ padding: 24 }}>
      <div style={{ marginBottom: 16 }}>
        <Space>
          <Button icon={<ArrowLeftOutlined />} onClick={() => navigate(-1)}>
            返回
          </Button>
          <Button
            type="primary"
            icon={<PlayCircleOutlined />}
            onClick={() => navigate(`/project/${id}/interface/run/${currCase.interface_id}`)}
          >
            运行测试
          </Button>
        </Space>
      </div>

      <Card title={currCase.casename}>
        <Descriptions bordered column={1} size="small">
          <Descriptions.Item label="用例名称">{currCase.casename}</Descriptions.Item>
          <Descriptions.Item label="测试状态">
            <Tag
              color={
                currCase.test_status === 'ok'
                  ? 'green'
                  : currCase.test_status === 'error'
                    ? 'red'
                    : 'orange'
              }
            >
              {currCase.test_status || '未测试'}
            </Tag>
          </Descriptions.Item>
          <Descriptions.Item label="关联接口ID">{currCase.interface_id}</Descriptions.Item>
          <Descriptions.Item label="创建时间">
            {new Date(currCase.add_time * 1000).toLocaleString()}
          </Descriptions.Item>
        </Descriptions>

        {currCase.test_res_body && (
          <Card title="测试响应" style={{ marginTop: 16 }} size="small">
            <pre
              style={{
                background: '#f5f5f5',
                padding: 12,
                borderRadius: 4,
                overflow: 'auto',
                maxHeight: 300,
              }}
            >
              {(() => {
                try {
                  return JSON.stringify(
                    JSON.parse(currCase.test_res_body),
                    null,
                    2,
                  );
                } catch {
                  return currCase.test_res_body;
                }
              })()}
            </pre>
          </Card>
        )}

        {currCase.test_script && (
          <Card title="测试脚本" style={{ marginTop: 16 }} size="small">
            <pre
              style={{
                background: '#1e1e1e',
                color: '#d4d4d4',
                padding: 12,
                borderRadius: 4,
                overflow: 'auto',
                maxHeight: 200,
              }}
            >
              {currCase.test_script}
            </pre>
          </Card>
        )}
      </Card>
    </div>
  );
};

export default InterfaceCaseContent;
