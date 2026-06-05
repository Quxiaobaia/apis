/**
 * InterfaceList - Table view of interfaces
 */
import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Table, Tag, Button, Input, Select, Space, Dropdown, message } from 'antd';
import { PlusOutlined, EllipsisOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import { useInterfaceStore } from '../../../stores/interface';
import { METHOD_COLOR } from '../../../types/constants';

const InterfaceList: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    totalTableList,
    totalCount,
    fetchInterfaceList,
    deleteInterfaceData,
  } = useInterfaceStore();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (id) {
      setLoading(true);
      fetchInterfaceList({ project_id: Number(id) }).finally(() => setLoading(false));
    }
  }, [id, fetchInterfaceList]);

  const handleDelete = async (interfaceId: number) => {
    try {
      await deleteInterfaceData(interfaceId);
      message.success('接口已删除');
      if (id) fetchInterfaceList({ project_id: Number(id) });
    } catch {
      /* handled */
    }
  };

  const columns = [
    {
      title: '接口名称',
      dataIndex: 'title',
      key: 'title',
      render: (text: string, record: { _id: number }) => (
        <a onClick={() => navigate(`/project/${id}/interface/api/${record._id}`)}>{text}</a>
      ),
    },
    {
      title: '接口路径',
      dataIndex: 'path',
      key: 'path',
      render: (text: string, record: { method: string }) => (
        <Space>
          <Tag color={METHOD_COLOR[record.method]}>{record.method}</Tag>
          <span style={{ fontFamily: 'monospace', fontSize: 13 }}>{text}</span>
        </Space>
      ),
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => (
        <Tag color={status === 'done' ? 'green' : 'orange'}>
          {status === 'done' ? '已完成' : '未完成'}
        </Tag>
      ),
    },
    {
      title: '操作',
      key: 'action',
      width: 80,
      render: (_: unknown, record: { _id: number }) => (
        <Dropdown
          menu={{
            items: [
              {
                key: 'edit',
                icon: <EditOutlined />,
                label: '编辑',
                onClick: () => navigate(`/project/${id}/interface/api/${record._id}`),
              },
              {
                key: 'delete',
                icon: <DeleteOutlined />,
                label: '删除',
                danger: true,
                onClick: () => handleDelete(record._id),
              },
            ],
          }}
        >
          <Button type="text" size="small" icon={<EllipsisOutlined />} />
        </Dropdown>
      ),
    },
  ];

  return (
    <div style={{ padding: 24 }}>
      <div style={{ marginBottom: 16 }}>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => navigate(`/project/${id}/interface/add`)}
        >
          添加接口
        </Button>
      </div>
      <Table
        dataSource={totalTableList}
        columns={columns}
        rowKey="_id"
        loading={loading}
        pagination={{ total: totalCount, pageSize: 20, showSizeChanger: false }}
      />
    </div>
  );
};

export default InterfaceList;
