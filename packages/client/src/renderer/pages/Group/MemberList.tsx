/**
 * MemberList - Group member management
 */
import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Table, Tag, Select, Button, Popconfirm, message, Space } from 'antd';
import { DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import { useGroupStore } from '../../stores/group';
import { usePermission } from '../../hooks/usePermission';
import { useAuthStore } from '../../stores/auth';

const ROLE_COLORS: Record<string, string> = {
  owner: 'gold',
  dev: 'blue',
};

const MemberList: React.FC = () => {
  const { groupId } = useParams<{ groupId: string }>();
  const { member, fetchGroupMemberList, delMember, changeMemberRole } = useGroupStore();
  const user = useAuthStore((s) => s.user);
  const { isOwner } = usePermission(user?.role || '', '');

  useEffect(() => {
    if (groupId) {
      fetchGroupMemberList(Number(groupId));
    }
  }, [groupId, fetchGroupMemberList]);

  const handleDelete = async (uid: number) => {
    if (!groupId) return;
    try {
      await delMember({ id: Number(groupId), member_uid: uid });
      message.success('已移除成员');
    } catch {
      // handled by interceptor
    }
  };

  const handleRoleChange = async (uid: number, role: string) => {
    if (!groupId) return;
    try {
      await changeMemberRole({ id: Number(groupId), member_uid: uid, role });
      message.success('角色已更新');
    } catch {
      // handled by interceptor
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
            ]}
          />
        ) : (
          <Tag color={ROLE_COLORS[role] || 'default'}>
            {role === 'owner' ? '创建者' : '开发者'}
          </Tag>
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
      <Table dataSource={member} columns={columns} rowKey="uid" pagination={false} />
    </div>
  );
};

export default MemberList;
