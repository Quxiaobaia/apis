/**
 * InterfaceContent - Read-only view of a single interface
 */
import React, { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Descriptions, Tag, Tabs, Table, Button, Space, Card, Typography } from 'antd';
import { EditOutlined, PlayCircleOutlined, ArrowLeftOutlined } from '@ant-design/icons';
import { useInterfaceStore } from '../../../stores/interface';
import { METHOD_COLOR } from '../../../types/constants';

const InterfaceContent: React.FC = () => {
  const { id, actionId } = useParams<{ id: string; actionId: string }>();
  const navigate = useNavigate();
  const { curdata, fetchInterfaceData } = useInterfaceStore();
  const data = curdata as Record<string, unknown>;

  useEffect(() => {
    if (actionId) {
      fetchInterfaceData(Number(actionId));
    }
  }, [actionId, fetchInterfaceData]);

  if (!data || !data._id) {
    return (
      <div style={{ padding: 40, textAlign: 'center', color: '#999' }}>
        加载中...
      </div>
    );
  }

  const reqQuery = (data.req_query as Array<Record<string, string>>) || [];
  const reqHeaders = (data.req_headers as Array<Record<string, string>>) || [];
  const reqParams = (data.req_params as Array<Record<string, string>>) || [];
  const reqBodyForm = (data.req_body_form as Array<Record<string, string>>) || [];

  return (
    <div style={{ padding: 24 }}>
      <div style={{ marginBottom: 16 }}>
        <Space>
          <Button icon={<ArrowLeftOutlined />} onClick={() => navigate(-1)}>
            返回
          </Button>
          <Button
            type="primary"
            icon={<EditOutlined />}
            onClick={() =>
              navigate(`/project/${id}/interface/edit/${actionId}`)
            }
          >
            编辑
          </Button>
          <Button
            icon={<PlayCircleOutlined />}
            onClick={() =>
              navigate(`/project/${id}/interface/run/${actionId}`)
            }
          >
            运行
          </Button>
        </Space>
      </div>

      <Card>
        <Descriptions bordered column={1} size="small">
          <Descriptions.Item label="接口名称">{data.title as string}</Descriptions.Item>
          <Descriptions.Item label="接口路径">
            <Tag color={METHOD_COLOR[data.method as string] || '#999'}>
              {data.method as string}
            </Tag>
            <span style={{ fontFamily: 'monospace', marginLeft: 8 }}>
              {data.path as string}
            </span>
          </Descriptions.Item>
          <Descriptions.Item label="状态">
            <Tag color={data.status === 'done' ? 'green' : 'orange'}>
              {data.status === 'done' ? '已完成' : '未完成'}
            </Tag>
          </Descriptions.Item>
          <Descriptions.Item label="描述">{data.desc as string || '-'}</Descriptions.Item>
        </Descriptions>
      </Card>

      <Tabs
        style={{ marginTop: 16 }}
        items={[
          ...(reqParams.length > 0
            ? [
                {
                  key: 'params',
                  label: `PATH PARAMETERS (${reqParams.length})`,
                  children: (
                    <Table
                      dataSource={reqParams}
                      columns={[
                        { title: '参数名', dataIndex: 'name', key: 'name' },
                        { title: '示例值', dataIndex: 'example', key: 'example' },
                        { title: '描述', dataIndex: 'desc', key: 'desc' },
                      ]}
                      rowKey="name"
                      pagination={false}
                      size="small"
                    />
                  ),
                },
              ]
            : []),
          ...(reqQuery.length > 0
            ? [
                {
                  key: 'query',
                  label: `QUERY PARAMETERS (${reqQuery.length})`,
                  children: (
                    <Table
                      dataSource={reqQuery}
                      columns={[
                        { title: '参数名', dataIndex: 'name', key: 'name' },
                        { title: '必填', dataIndex: 'required', key: 'required',
                          render: (v: string) => v === '1' ? '是' : '否' },
                        { title: '示例值', dataIndex: 'example', key: 'example' },
                        { title: '描述', dataIndex: 'desc', key: 'desc' },
                      ]}
                      rowKey="name"
                      pagination={false}
                      size="small"
                    />
                  ),
                },
              ]
            : []),
          ...(reqHeaders.length > 0
            ? [
                {
                  key: 'headers',
                  label: `HEADERS (${reqHeaders.length})`,
                  children: (
                    <Table
                      dataSource={reqHeaders}
                      columns={[
                        { title: '参数名', dataIndex: 'name', key: 'name' },
                        { title: '必填', dataIndex: 'required', key: 'required',
                          render: (v: string) => v === '1' ? '是' : '否' },
                        { title: '示例值', dataIndex: 'example', key: 'example' },
                        { title: '描述', dataIndex: 'desc', key: 'desc' },
                      ]}
                      rowKey="name"
                      pagination={false}
                      size="small"
                    />
                  ),
                },
              ]
            : []),
          ...(reqBodyForm.length > 0
            ? [
                {
                  key: 'body',
                  label: `BODY (${reqBodyForm.length})`,
                  children: (
                    <Table
                      dataSource={reqBodyForm}
                      columns={[
                        { title: '参数名', dataIndex: 'name', key: 'name' },
                        { title: '类型', dataIndex: 'type', key: 'type' },
                        { title: '必填', dataIndex: 'required', key: 'required',
                          render: (v: string) => v === '1' ? '是' : '否' },
                        { title: '示例值', dataIndex: 'example', key: 'example' },
                        { title: '描述', dataIndex: 'desc', key: 'desc' },
                      ]}
                      rowKey="name"
                      pagination={false}
                      size="small"
                    />
                  ),
                },
              ]
            : []),
          {
            key: 'response',
            label: '返回响应',
            children: (
              <pre style={{ background: '#f5f5f5', padding: 16, borderRadius: 4, overflow: 'auto' }}>
                {data.res_body ? JSON.stringify(JSON.parse(data.res_body as string), null, 2) : '无'}
              </pre>
            ),
          },
        ]}
      />
    </div>
  );
};

export default InterfaceContent;
