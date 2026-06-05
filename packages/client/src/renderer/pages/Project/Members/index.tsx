/**
 * Project Members page - Manage project members
 */
import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Table, Tag, Select, Button, Popconfirm, message } from 'antd';
import { DeleteOutlined } from '@ant-design/icons';
import { useProjectStore } from '../../../stores/project';
import { useAuthStore } from '../../../stores/auth';
import { usePermission } from '../../../hooks/usePermission';

const ROLE_COLORS: Record<string, string> = {
  owner: 'gold',
  dev: 'blue',
  guest: 'green',
};

const MembersPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { currProject, getProject, delMember, changeMemberRole } = useProjectStore();
  const user = useAuthStore((s) => s.user);
  const { isOwner } = usePermission(user?.role || '', '');

  useEffect(() => {
    if (id) {
      getProject(Number(id));
    }
  }, [id, getProject]);

  const members = currProject?.members || [];

  const handleDelete = async (uid: number) => {
    if (!id) return;
    try {
      await delMember({ id: Number(id), member_uid: uid });
      getProject(Number(id));
      message.success('已移除成员');
    } catch {
      /* handled */
    }
  };

  const handleRoleChange = async (uid: number, role: string) => {
    if (!id) return;
    try {
      await changeMemberRole({ id: Number(id), member_uid: uid, role });
      getProject(Number(id));
      message.success('角色已更新');
    } catch {
      /* handled */
    }
  };

  const columns = [
    { title: '用户名', dataIndex: 'username', key: 'username' },
    { title: '邮箱', dataIndex: 'email', key: 'email' },
    {
      title: '角色',
      dataIndex: 'role',
      key: 'role',
      render: (role: string, record: { uid: number }) =>
        isOwner ? (
          <Select
            value={role}
            size="small"
            style={{ width: 100 }}
            onChange={(val) => handleRoleChange(record.uid, val)}
            options={[
              { value: 'owner', label: '创建者' },
              { value: 'dev', label: '开发者' },
              { value: 'guest', label: '访客' },
            ]}
          />
        ) : (
          <Tag color={ROLE_COLORS[role] || 'default'}>{role}</Tag>
        ),
    },
    ...(isOwner
      ? [
          {
            title: '操作',
            key: 'action',
            render: (_: unknown, record: { uid: number }) => (
              <Popconfirm
                title="确定要移除该成员吗？"
                onConfirm={() => handleDelete(record.uid)}
              >
                <Button type="link" danger icon={<DeleteOutlined />} size="small">
                  移除
                </Button>
              </Popconfirm>
            ),
          },
        ]
      : []),
  ];

  return (
    <div style={{ padding: 24 }}>
      <Table dataSource={members} columns={columns} rowKey="uid" pagination={false} />
    </div>
  );
};

export default MembersPage;
