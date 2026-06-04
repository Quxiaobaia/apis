/**
 * GroupList - Left sidebar team list (YApi style)
 */
import React, { useState, useEffect } from 'react';
import { Input, Modal, message, Tooltip, Popover } from 'antd';
import { PlusOutlined, TeamOutlined, EditOutlined, DeleteOutlined, SearchOutlined } from '@ant-design/icons';
import { teamApi } from '../../../services/team';
import { useTeamStore } from '../../../stores/team';
import { useAuthStore } from '../../../stores/auth';
import './GroupList.scss';

const { Search } = Input;

const GroupList: React.FC = () => {
  const { user } = useAuthStore();
  const { teams, currentTeam, setCurrentTeam, setTeams } = useTeamStore();
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupDesc, setNewGroupDesc] = useState('');
  const [filteredTeams, setFilteredTeams] = useState<any[]>([]);

  useEffect(() => {
    setFilteredTeams(teams);
  }, [teams]);

  const handleSearch = (value: string) => {
    if (!value) {
      setFilteredTeams(teams);
    } else {
      setFilteredTeams(teams.filter(t => new RegExp(value, 'i').test(t.group_name || t.name)));
    }
  };

  const handleAddGroup = async () => {
    if (!newGroupName.trim()) {
      message.warning('请输入团队名称');
      return;
    }
    try {
      const res = await teamApi.create({
        group_name: newGroupName,
        group_desc: newGroupDesc,
      });
      message.success('创建成功');
      setAddModalVisible(false);
      setNewGroupName('');
      setNewGroupDesc('');
      // Reload teams
      const r = await teamApi.getMyTeams();
      setTeams(r.data || []);
      if (r.data?.length) {
        setCurrentTeam(r.data[0]);
      }
    } catch (err: any) {
      message.error(err.response?.data?.message || '创建失败');
    }
  };

  const handleSelectTeam = (team: any) => {
    setCurrentTeam(team);
    window.location.href = `/group/${team._id || team.id}`;
  };

  return (
    <div className="group-list">
      {/* Header */}
      <div className="group-list-header">
        <span className="group-list-title">我的团队</span>
        {(user?.role === 'admin' || user?.study !== false) && (
          <Tooltip title="添加团队">
            <PlusOutlined
              className="group-list-add-btn"
              onClick={() => setAddModalVisible(true)}
            />
          </Tooltip>
        )}
      </div>

      {/* Search */}
      <div className="group-list-search">
        <Input
          placeholder="搜索团队"
          prefix={<SearchOutlined style={{ color: '#bfbfbf' }} />}
          onChange={(e) => handleSearch(e.target.value)}
          allowClear
        />
      </div>

      {/* Team List */}
      <div className="group-list-items">
        {filteredTeams.map((team) => (
          <div
            key={team._id || team.id}
            className={`group-list-item ${
              (currentTeam?._id === team._id || currentTeam?.id === team.id) ? 'active' : ''
            }`}
            onClick={() => handleSelectTeam(team)}
          >
            <TeamOutlined className="group-list-item-icon" />
            <span className="group-list-item-name">{team.group_name || team.name}</span>
            {(user?.role === 'admin' || team.role === 'owner') && (
              <EditOutlined
                className="group-list-item-edit"
                onClick={(e) => {
                  e.stopPropagation();
                  setEditMode(true);
                  setNewGroupName(team.group_name || team.name);
                  setNewGroupDesc(team.group_desc || team.description || '');
                }}
              />
            )}
          </div>
        ))}
      </div>

      {/* Add/Edit Group Modal */}
      <Modal
        title={editMode ? '编辑团队' : '新建团队'}
        open={addModalVisible || editMode}
        onOk={editMode ? handleEditGroup : handleAddGroup}
        onCancel={() => {
          setAddModalVisible(false);
          setEditMode(false);
          setNewGroupName('');
          setNewGroupDesc('');
        }}
        okText="确定"
        cancelText="取消"
      >
        <div style={{ padding: '16px 0' }}>
          <div style={{ marginBottom: 16 }}>
            <label>团队名称</label>
            <Input
              value={newGroupName}
              onChange={(e) => setNewGroupName(e.target.value)}
              placeholder="请输入团队名称"
            />
          </div>
          <div>
            <label>团队描述</label>
            <Input.TextArea
              value={newGroupDesc}
              onChange={(e) => setNewGroupDesc(e.target.value)}
              placeholder="请输入团队描述"
              rows={3}
            />
          </div>
        </div>
      </Modal>
    </div>
  );
};

// Placeholder for edit function
const handleEditGroup = async () => {
  // TODO: implement edit group
};

export default GroupList;
