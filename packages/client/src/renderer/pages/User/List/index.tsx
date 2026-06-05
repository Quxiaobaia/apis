/**
 * User List page - Admin only, manage all users
 * Route: /user/list
 */
import React, { useState, useEffect } from 'react';
import { useAuthStore } from '../../../stores/auth';
import { authApi } from '../../../services/auth';
import {
  Card,
  Table,
  Input,
  Select,
  Popconfirm,
  Tag,
  message,
  Empty,
  Space,
  Button,
} from 'antd';
import { DeleteOutlined, ReloadOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';

const ROLE_OPTIONS = [
  { value: 'admin', label: '管理员' },
  { value: 'dev', label: '开发者' },
  { value: 'guest', label: '访客' },
];

const ROLE_COLORS: Record<string, string> = {
  admin: 'red',
  owner: 'gold',
  dev: 'blue',
  guest: 'green',
  member: 'default',
};

interface UserItem {
  _id: number;
  email: string;
  username: string;
  role: string;
  type: string;
  add_time: number;
  up_time?: number;
}

const PAGE_SIZE = 10;

const UserListPage: React.FC = () => {
  const user = useAuthStore((s) => s.user);
  const isAdmin = user?.role === 'admin';

  const [users, setUsers] = useState<UserItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [total, setTotal] = useState(0);
  const [current, setCurrent] = useState(1);

  const fetchUsers = async (page = current) => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const res = await authApi.getUserList(page, PAGE_SIZE);
      const result = res.data;
      setUsers(result.list || []);
      setTotal(result.count || 0);
    } catch {
      /* handled by interceptor */
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAdmin) {
      fetchUsers(1);
    }
  }, [isAdmin]);

  const handleSearch = async (q: string) => {
    if (!q.trim()) {
      fetchUsers(1);
      return;
    }
    setLoading(true);
    try {
      const res = await authApi.search(q);
      setUsers(res.data || []);
      setTotal(res.data?.length || 0);
    } catch {
      /* handled */
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (uid: number) => {
    setDeletingId(uid);
    try {
      await authApi.deleteUser(uid);
      message.success('用户已删除');
      fetchUsers();
    } catch {
      /* handled */
    } finally {
      setDeletingId(null);
    }
  };

  const handleRoleChange = async (uid: number, role: string) => {
    try {
      await authApi.updateUser(uid, { role });
      message.success('角色已更新');
      fetchUsers();
    } catch {
      /* handled */
    }
  };

  const handlePageChange = (page: number) => {
    setCurrent(page);
    fetchUsers(page);
  };

  if (!isAdmin) {
    return (
      <div style={{ padding: 24 }}>
        <Empty description="仅管理员可访问此页面" />
      </div>
    );
  }

  const columns: ColumnsType<UserItem> = [
    {
      title: '用户名',
      dataIndex: 'username',
      key: 'username',
      width: 150,
    },
    {
      title: '邮箱',
      dataIndex: 'email',
      key: 'email',
      width: 220,
    },
    {
      title: '角色',
      dataIndex: 'role',
      key: 'role',
      width: 120,
      render: (role: string, record) =>
        record._id === user?._id ? (
          <Tag color={ROLE_COLORS[role] || 'default'}>
            {role}
          </Tag>
        ) : (
          <Select
            value={role}
            size="small"
            style={{ width: 100 }}
            options={ROLE_OPTIONS}
            onChange={(val) => handleRoleChange(record._id, val)}
          />
        ),
    },
    {
      title: '类型',
      dataIndex: 'type',
      key: 'type',
      width: 100,
      render: (type: string) => (
        <Tag>{type === 'site' ? '站内' : '第三方'}</Tag>
      ),
    },
    {
      title: '注册时间',
      dataIndex: 'add_time',
      key: 'add_time',
      width: 180,
      render: (t: number) =>
        t ? new Date(t * 1000).toLocaleString('zh-CN') : '-',
    },
    {
      title: '操作',
      key: 'action',
      width: 100,
      render: (_, record) =>
        record._id !== user?._id ? (
          <Popconfirm
            title="确定要删除该用户吗？"
            onConfirm={() => handleDelete(record._id)}
            okText="确定"
            cancelText="取消"
          >
            <Button
              type="link"
              danger
              icon={<DeleteOutlined />}
              size="small"
              loading={deletingId === record._id}
            >
              删除
            </Button>
          </Popconfirm>
        ) : null,
    },
  ];

  return (
    <div style={{ padding: 24, maxWidth: 1000 }}>
      <Card
        title="用户管理"
        extra={
          <Space>
            <Input.Search
              placeholder="搜索用户名/邮箱"
              onSearch={handleSearch}
              style={{ width: 220 }}
              allowClear
            />
            <Button icon={<ReloadOutlined />} onClick={() => fetchUsers(1)} />
          </Space>
        }
      >
        <Table<UserItem>
          dataSource={users}
          columns={columns}
          rowKey="_id"
          loading={loading}
          pagination={{
            current,
            pageSize: PAGE_SIZE,
            total,
            onChange: handlePageChange,
            showSizeChanger: false,
          }}
        />
      </Card>
    </div>
  );
};

export default UserListPage;

