/**
 * Projects page - Project list with create/edit/delete
 */
import React, { useEffect, useState } from 'react';
import { Card, Typography, List, Button, Space, Modal, Input, Select, message, Popconfirm } from 'antd';
import { PlusOutlined, ProjectOutlined, DeleteOutlined, TeamOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useProjectStore } from '../../stores/project';
import { projectApi } from '../../services/project';
import { teamApi, type ITeam } from '../../services/team';

const ProjectsPage: React.FC = () => {
  const navigate = useNavigate();
  const { projectList, setProjectList, setCurrentProject } = useProjectStore();
  const [createOpen, setCreateOpen] = useState(false);
  const [createName, setCreateName] = useState('');
  const [createDesc, setCreateDesc] = useState('');
  const [createTeamId, setCreateTeamId] = useState<string>('');
  const [creating, setCreating] = useState(false);
  const [teams, setTeams] = useState<ITeam[]>([]);

  useEffect(() => {
    loadProjects();
    loadTeams();
  }, []);

  const loadProjects = async () => {
    try {
      const res = await projectApi.list();
      setProjectList(res.data as any);
    } catch {
      console.error('Failed to load projects');
    }
  };

  const loadTeams = async () => {
    try {
      const res = await teamApi.list();
      setTeams(res.data as ITeam[]);
    } catch {
      console.error('Failed to load teams');
    }
  };

  const handleCreate = async () => {
    if (!createName.trim()) {
      message.warning('请输入项目名称');
      return;
    }
    if (!createTeamId) {
      message.warning('请选择所属团队');
      return;
    }
    setCreating(true);
    try {
      await projectApi.create({
        name: createName.trim(),
        description: createDesc.trim(),
        teamId: createTeamId,
      });
      setCreateOpen(false);
      setCreateName('');
      setCreateDesc('');
      setCreateTeamId('');
      message.success('项目创建成功');
      await loadProjects();
    } catch (err: any) {
      const msg = err?.response?.data?.message || '项目创建失败';
      message.error(msg);
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (projectId: string) => {
    try {
      await projectApi.delete(projectId);
      message.success('项目已删除');
      loadProjects();
    } catch {
      message.error('删除失败');
    }
  };

  const handleEnter = (project: any) => {
    setCurrentProject(project);
    navigate(`/projects/${project._id}`);
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <Typography.Title level={4} style={{ margin: 0 }}>
          <ProjectOutlined style={{ marginRight: 8 }} />
          项目管理
        </Typography.Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreateOpen(true)}>
          新建项目
        </Button>
      </div>

      <Card>
        <List
          dataSource={projectList}
          locale={{ emptyText: '暂无项目，点击上方按钮创建第一个项目' }}
          renderItem={(project: any) => (
            <List.Item
              style={{ cursor: 'pointer' }}
              onClick={() => handleEnter(project)}
              actions={[
                <Popconfirm
                  key="delete"
                  title="确定删除此项目？"
                  description="删除后不可恢复"
                  onConfirm={(e) => {
                    e?.stopPropagation();
                    handleDelete(project._id);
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
                avatar={<ProjectOutlined style={{ fontSize: 24, color: '#1677ff' }} />}
                title={project.name}
                description={
                  <Space size={16}>
                    <span>{project.description || '暂无描述'}</span>
                    {project.team && typeof project.team === 'object' && (
                      <span style={{ color: '#8c8c8c' }}>
                        <TeamOutlined style={{ marginRight: 4 }} />
                        {(project.team as any).name}
                      </span>
                    )}
                  </Space>
                }
              />
            </List.Item>
          )}
        />
      </Card>

      <Modal
        title="新建项目"
        open={createOpen}
        onOk={handleCreate}
        onCancel={() => {
          setCreateOpen(false);
          setCreateName('');
          setCreateDesc('');
          setCreateTeamId('');
        }}
        confirmLoading={creating}
        okText="创建"
        cancelText="取消"
      >
        <Space direction="vertical" style={{ width: '100%' }} size="middle">
          <div>
            <Typography.Text strong>所属团队</Typography.Text>
            <Select
              placeholder="请选择团队"
              value={createTeamId || undefined}
              onChange={(val) => setCreateTeamId(val)}
              style={{ width: '100%', marginTop: 4 }}
              options={teams.map((t) => ({ label: t.name, value: t._id }))}
              notFoundContent="暂无团队，请先创建团队"
            />
          </div>
          <div>
            <Typography.Text strong>项目名称</Typography.Text>
            <Input
              placeholder="请输入项目名称"
              value={createName}
              onChange={(e) => setCreateName(e.target.value)}
              style={{ marginTop: 4 }}
            />
          </div>
          <div>
            <Typography.Text strong>项目描述</Typography.Text>
            <Input.TextArea
              placeholder="请输入项目描述（可选）"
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

export default ProjectsPage;
