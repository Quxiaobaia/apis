/**
 * Teams page - Team list with create/edit/delete
 */
import React, { useEffect, useState } from 'react';
import { Card, Typography, List, Button, Space, Modal, Input, message, Popconfirm } from 'antd';
import { PlusOutlined, TeamOutlined, DeleteOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { teamApi, type ITeam } from '../../services/team';

const TeamsPage: React.FC = () => {
  const navigate = useNavigate();
  const [teams, setTeams] = useState<ITeam[]>([]);
  const [loading, setLoading] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [createName, setCreateName] = useState('');
  const [createDesc, setCreateDesc] = useState('');
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    loadTeams();
  }, []);

  const loadTeams = async () => {
    setLoading(true);
    try {
      const res = await teamApi.list();
      setTeams(res.data as any);
    } catch {
      console.error('Failed to load teams');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    if (!createName.trim()) return;
    setCreating(true);
    try {
      await teamApi.create({
        name: createName.trim(),
        description: createDesc.trim(),
      });
      setCreateOpen(false);
      setCreateName('');
      setCreateDesc('');
      message.success('团队创建成功');
      loadTeams();
    } catch (err: any) {
      const msg = err?.response?.data?.message || '团队创建失败';
      message.error(msg);
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (teamId: string) => {
    try {
      await teamApi.delete(teamId);
      message.success('团队已删除');
      loadTeams();
    } catch {
      message.error('删除失败');
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <Typography.Title level={4} style={{ margin: 0 }}>
          <TeamOutlined style={{ marginRight: 8 }} />
          团队管理
        </Typography.Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreateOpen(true)}>
          新建团队
        </Button>
      </div>

      <Card>
        <List
          loading={loading}
          dataSource={teams}
          locale={{ emptyText: '暂无团队，点击上方按钮创建第一个团队' }}
          renderItem={(team) => (
            <List.Item
              style={{ cursor: 'pointer' }}
              onClick={() => navigate(`/team/${team._id}`)}
              actions={[
                <Popconfirm
                  key="delete"
                  title="确定删除此团队？"
                  description="删除后不可恢复"
                  onConfirm={(e) => {
                    e?.stopPropagation();
                    handleDelete(team._id);
                  }}
                  onCancel={(e) => e?.stopPropagation()}
                  okText="删除"
                  cancelText="取消"
                >
                  <Button
                    type="text"
                    danger
                    icon={<DeleteOutlined />}
                    onClick={(e) => e.stopPropagation()}
                  />
                </Popconfirm>,
              ]}
            >
              <List.Item.Meta
                avatar={<TeamOutlined style={{ fontSize: 24, color: '#722ed1' }} />}
                title={team.name}
                description={team.description || '暂无描述'}
              />
            </List.Item>
          )}
        />
      </Card>

      <Modal
        title="新建团队"
        open={createOpen}
        onOk={handleCreate}
        onCancel={() => {
          setCreateOpen(false);
          setCreateName('');
          setCreateDesc('');
        }}
        confirmLoading={creating}
        okText="创建"
        cancelText="取消"
      >
        <Space direction="vertical" style={{ width: '100%' }} size="middle">
          <div>
            <Typography.Text strong>团队名称</Typography.Text>
            <Input
              placeholder="请输入团队名称"
              value={createName}
              onChange={(e) => setCreateName(e.target.value)}
              style={{ marginTop: 4 }}
            />
          </div>
          <div>
            <Typography.Text strong>团队描述</Typography.Text>
            <Input.TextArea
              placeholder="请输入团队描述（可选）"
              value={createDesc}
              onChange={(e) => setCreateDesc(e.target.value)}
              rows={3}
              style={{ marginTop: 4 }}
            />
          </div>
        </Space>
      </Modal>
    </div>
  );
};

export default TeamsPage;
