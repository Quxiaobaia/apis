/**
 * MemberList - Team members management (YApi style)
 */
import React, { useEffect, useState } from 'react';
import { Table, Button, Input, Tag, message, Modal, AutoComplete } from 'antd';
import { PlusOutlined, UserOutlined } from '@ant-design/icons';
import { teamApi } from '../../../services/team';
import { useTeamStore } from '../../../stores/team';

interface Member {
  uid: number;
  username: string;
  email: string;
  role: string;
  add_time?: number;
}

const MemberList: React.FC = () => {
  const { currentTeam } = useTeamStore();
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(false);
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [searchValue, setSearchValue] = useState('');
  const [userOptions, setUserOptions] = useState<any[]>([]);

  useEffect(() => {
    if (currentTeam?._id || currentTeam?.id) {
      loadMembers();
    }
  }, [currentTeam]);

  const loadMembers = async () => {
    try {
      setLoading(true);
      const teamId = currentTeam?._id || currentTeam?.id;
      const res = await teamApi.getMembers(teamId);
      setMembers(res.data || []);
    } catch (err: any) {
      message.error(err.response?.data?.message || '加载成员失败');
    } finally {
      setLoading(false);
    }
  };

  const handleAddMember = async () => {
    // TODO: implement add member
    message.info('添加成员功能开发中');
    setAddModalVisible(false);
  };

  const handleRemoveMember = async (uid: number) => {
    try {
      const teamId = currentTeam?._id || currentTeam?.id;
      await teamApi.removeMember(teamId, uid);
      message.success('移除成功');
      loadMembers();
    } catch (err: any) {
      message.error(err.response?.data?.message || '移除失败');
    }
  };

  const handleSearchUser = (value: string) => {
    setSearchValue(value);
    if (value.length < 2) {
      setUserOptions([]);
      return;
    }
    // TODO: call user search API
    setUserOptions([]);
  };

  const columns = [
    {
      title: '用户名',
      dataIndex: 'username',
      key: 'username',
      render: (text: string) => (
        <span>
          <UserOutlined style={{ marginRight: 8, color: '#1890ff' }} />
          {text}
        </span>
      ),
    },
    {
      title: '邮箱',
      dataIndex: 'email',
      key: 'email',
    },
    {
      title: '角色',
      dataIndex: 'role',
      key: 'role',
      render: (role: string) => {
        const colorMap: Record<string, string> = {
          owner: 'gold',
          admin: 'red',
          dev: 'blue',
          guest: 'green',
        };
        return <Tag color={colorMap[role] || 'default'}>{role}</Tag>;
      },
    },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: Member) => (
        <Button
          type="link"
          danger
          onClick={() => handleRemoveMember(record.uid)}
        >
          移除
        </Button>
      ),
    },
  ];

  return (
    <div className="member-list-container">
      <div className="member-list-toolbar">
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => setAddModalVisible(true)}
          style={{
            background: 'linear-gradient(135deg, #6d69fe 0%, #48a0fa 100%)',
            border: 'none',
          }}
        >
          添加成员
        </Button>
      </div>

      <Table
        columns={columns}
        dataSource={members}
        loading={loading}
        rowKey="uid"
        pagination={false}
        style={{ marginTop: 16 }}
      />

      {/* Add Member Modal */}
      <Modal
        title="添加成员"
        open={addModalVisible}
        onOk={handleAddMember}
        onCancel={() => {
          setAddModalVisible(false);
          setSearchValue('');
          setUserOptions([]);
        }}
        okText="添加"
        cancelText="取消"
      >
        <div style={{ padding: '16px 0' }}>
          <AutoComplete
            value={searchValue}
            onSearch={handleSearchUser}
            placeholder="搜索用户名或邮箱"
            style={{ width: '100%' }}
            options={userOptions}
          />
        </div>
      </Modal>
    </div>
  );
};

export default MemberList;
