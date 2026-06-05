/**
 * InterfaceColContent - Test collection detail with case list
 */
import React, { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Table, Button, Tag, Space, Card, Typography, message } from 'antd';
import { PlusOutlined, PlayCircleOutlined } from '@ant-design/icons';
import { useInterfaceColStore } from '../../../../stores/interfaceCol';

const InterfaceColContent: React.FC = () => {
  const { id, actionId } = useParams<{ id: string; actionId: string }>();
  const navigate = useNavigate();
  const { currCaseList, currColId, fetchCaseList, interfaceColList } =
    useInterfaceColStore();

  useEffect(() => {
    if (actionId) {
      fetchCaseList(Number(actionId));
    }
  }, [actionId, fetchCaseList]);

  const col = interfaceColList.find((c) => c._id === Number(actionId));

  if (!col) {
    return (
      <div style={{ padding: 40, textAlign: 'center', color: '#999' }}>
        加载中...
      </div>
    );
  }

  const columns = [
    {
      title: '用例名称',
      dataIndex: 'casename',
      key: 'casename',
      render: (text: string, record: { _id: number }) => (
        <a
          onClick={() =>
            navigate(
              `/project/${id}/interface/case/${record._id}`,
            )
          }
        >
          {text}
        </a>
      ),
    },
    {
      title: '状态',
      dataIndex: 'test_status',
      key: 'test_status',
      render: (status: string) => {
        const colorMap: Record<string, string> = {
          ok: 'green',
          error: 'red',
          invalid: 'orange',
        };
        return <Tag color={colorMap[status] || 'default'}>{status || '未测试'}</Tag>;
      },
    },
    {
      title: '操作',
      key: 'action',
      render: (_: unknown, record: { _id: number }) => (
        <Space>
          <Button
            size="small"
            icon={<PlayCircleOutlined />}
            onClick={() =>
              navigate(
                `/project/${id}/interface/case/${record._id}`,
              )
            }
          >
            测试
          </Button>
        </Space>
      ),
    },
  ];

  return (
    <div style={{ padding: 24 }}>
      <Card
        title={
          <Space>
            <Typography.Text strong>{col.name}</Typography.Text>
          </Space>
        }
        extra={
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() =>
              navigate(`/project/${id}/interface/col/${actionId}/add-case`)
            }
          >
            添加用例
          </Button>
        }
      >
        <Table
          dataSource={currCaseList}
          columns={columns}
          rowKey="_id"
          pagination={false}
        />
      </Card>
    </div>
  );
};

export default InterfaceColContent;
