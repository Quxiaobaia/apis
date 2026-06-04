/**
 * Team detail page with tabs: 团队项目 | 团队资源 | 动态 | 成员/权限 | 团队设置
 */
import React, { useEffect, useState, useCallback } from 'react';
import {
  Card,
  Typography,
  Tabs,
  Button,
  Space,
  Tag,
  Table,
  Modal,
  Input,
  message,
  Popconfirm,
  Select,
  Avatar,
  Badge,
  Dropdown,
  Switch,
  Empty,
  Tooltip,
} from 'antd';
import {
  TeamOutlined,
  PlusOutlined,
  DeleteOutlined,
  EditOutlined,
  UserOutlined,
  StarOutlined,
  MoreOutlined,
  ImportOutlined,
  ProjectOutlined,
  CrownOutlined,
  ApiOutlined,
  AppstoreOutlined,
  UnorderedListOutlined,
} from '@ant-design/icons';
import { useParams, useNavigate } from 'react-router-dom';
import { teamApi, type ITeam } from '../../services/team';
import { projectApi } from '../../services/project';
import { useProjectStore } from '../../stores/project';
import { useAuthStore } from '../../stores/auth';

const TeamPage: React.FC = () => {
  const { teamId } = useParams<{ teamId: string }>();
  const navigate = useNavigate();
  const { setCurrentProject } = useProjectStore();
  const { user } = useAuthStore();

  const currentUserId = (user as any)?._id;

  // Team data
  const [team, setTeam] = useState<ITeam | null>(null);
  const [loading, setLoading] = useState(true);

  // Project list tab
  const [projectList, setProjectList] = useState<any[]>([]);
  const [projectViewMode, setProjectViewMode] = useState<'grid' | 'list'>('grid');
  const [projectCreateOpen, setProjectCreateOpen] = useState(false);
  const [projectCreateName, setProjectCreateName] = useState('');
  const [projectCreateDesc, setProjectCreateDesc] = useState('');
  const [projectCreating, setProjectCreating] = useState(false);

  // Members tab
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('member');
  const [inviting, setInviting] = useState(false);

  // Settings tab
  const [teamNameEdit, setTeamNameEdit] = useState('');
  const [teamDescEdit, setTeamDescEdit] = useState('');
  const [saving, setSaving] = useState(false);

  // Tab
  const [activeTab, setActiveTab] = useState('projects');

  const loadTeam = useCallback(async () => {
    if (!teamId) return;
    setLoading(true);
    try {
      const res = await teamApi.get(teamId);
      const data = res.data as ITeam;
      setTeam(data);
      setTeamNameEdit(data.name);
      setTeamDescEdit(data.description || '');
    } catch {
      message.error('加载团队信息失败');
    } finally {
      setLoading(false);
    }
  }, [teamId]);

  const loadProjects = useCallback(async () => {
    if (!teamId) return;
    try {
      const res = await projectApi.listByTeam(teamId);
      setProjectList(res.data as any);
    } catch {
      // silent
    }
  }, [teamId]);

  useEffect(() => {
    loadTeam();
    loadProjects();
  }, [loadTeam, loadProjects]);

  // --- Project creation ---
  const handleProjectCreate = async () => {
    if (!projectCreateName.trim()) {
      message.warning('请输入项目名称');
      return;
    }
    if (!teamId) return;
    setProjectCreating(true);
    try {
      await projectApi.create({
        name: projectCreateName.trim(),
        description: projectCreateDesc.trim(),
        teamId,
      });
      setProjectCreateOpen(false);
      setProjectCreateName('');
      setProjectCreateDesc('');
      message.success('项目创建成功');
      loadProjects();
    } catch (err: any) {
      const msg = err?.response?.data?.message || '项目创建失败';
      message.error(msg);
    } finally {
      setProjectCreating(false);
    }
  };

  // --- Project delete ---
  const handleProjectDelete = async (projectId: string) => {
    try {
      await projectApi.delete(projectId);
      message.success('项目已删除');
      loadProjects();
    } catch {
      message.error('删除失败');
    }
  };

  // --- Enter project ---
  const handleEnterProject = (project: any) => {
    setCurrentProject(project);
    navigate(`/projects/${project._id}`);
  };

  // --- Team settings ---
  const handleTeamSave = async () => {
    if (!teamId) return;
    setSaving(true);
    try {
      await teamApi.update(teamId, {
        name: teamNameEdit.trim(),
        description: teamDescEdit.trim(),
      });
      message.success('保存成功');
      loadTeam();
    } catch (err: any) {
      const msg = err?.response?.data?.message || '保存失败';
      message.error(msg);
    } finally {
      setSaving(false);
    }
  };

  // --- Members ---
  const handleInvite = async () => {
    setInviting(true);
    try {
      // Team invite by email - calls server to add member
      // For now, placeholder
      message.info('邀请功能待实现');
    } finally {
      setInviting(false);
      setInviteOpen(false);
    }
  };

  // --- Member role change ---
  const handleRoleChange = async (userId: string, role: string) => {
    if (!teamId) return;
    try {
      await teamApi.updateMemberRole(teamId, userId, role);
      loadTeam();
      message.success('角色更新成功');
    } catch {
      message.error('更新失败');
    }
  };

  // --- Member remove ---
  const handleRemoveMember = async (userId: string) => {
    if (!teamId) return;
    try {
      await teamApi.removeMember(teamId, userId);
      loadTeam();
      message.success('已移除成员');
    } catch {
      message.error('移除失败');
    }
  };

  if (loading) {
    return <Card loading />;
  }

  if (!team) {
    return (
      <Empty description="团队不存在或无权访问" />
    );
  }

  // --- Project card render ---
  const renderProjectCard = (project: any) => {
    const colors = ['#1677ff', '#52c41a', '#fa8c16', '#722ed1', '#eb2f96', '#13c2c2'];
    const color = colors[projectList.indexOf(project) % colors.length];
    return (
      <Card
        key={project._id}
        hoverable
        size="small"
        style={{ width: 240, height: 160 }}
        onClick={() => handleEnterProject(project)}
        bodyStyle={{ padding: '16px 16px 12px', display: 'flex', flexDirection: 'column', height: '100%' }}
        actions={[
          <EditOutlined key="edit" onClick={(e) => { e.stopPropagation(); /* edit */ }} />,
          <StarOutlined key="star" onClick={(e) => e.stopPropagation()} />,
          <Dropdown
            key="more"
            menu={{
              items: [
                { key: 'delete', icon: <DeleteOutlined />, label: '删除', danger: true,
                  onClick: () => handleProjectDelete(project._id) },
              ],
            }}
            trigger={['click']}
          >
            <MoreOutlined onClick={(e) => e.stopPropagation()} />
          </Dropdown>,
        ]}
      >
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', marginBottom: 8 }}>
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: 6,
                background: color,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 10,
                flexShrink: 0,
              }}
            >
              <ProjectOutlined style={{ color: '#fff', fontSize: 16 }} />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <Typography.Text strong ellipsis style={{ fontSize: 14, display: 'block' }}>
                {project.name}
              </Typography.Text>
            </div>
          </div>
          <div style={{ flex: 1 }}>
            <Tag color="blue" style={{ fontSize: 11 }}>HTTP</Tag>
            <Typography.Paragraph
              type="secondary"
              ellipsis={{ rows: 2 }}
              style={{ fontSize: 12, marginBottom: 0, marginTop: 4 }}
            >
              {project.description || '暂无描述'}
            </Typography.Paragraph>
          </div>
        </div>
      </Card>
    );
  };

  // --- Project list render ---
  const renderProjectList = () => (
    <div style={{ marginTop: 16 }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 12 }}>
        <Space>
          <Typography.Text strong style={{ fontSize: 14 }}>全部项目</Typography.Text>
          <Tag>{projectList.length}</Tag>
          <Space size={4}>
            <Tooltip title="网格视图">
              <Button
                type={projectViewMode === 'grid' ? 'primary' : 'text'}
                size="small"
                icon={<AppstoreOutlined />}
                onClick={() => setProjectViewMode('grid')}
              />
            </Tooltip>
            <Tooltip title="列表视图">
              <Button
                type={projectViewMode === 'list' ? 'primary' : 'text'}
                size="small"
                icon={<UnorderedListOutlined />}
                onClick={() => setProjectViewMode('list')}
              />
            </Tooltip>
          </Space>
        </Space>
        <Space>
          <Button icon={<ImportOutlined />} size="small">导入项目</Button>
          <Button type="primary" icon={<PlusOutlined />} size="small" onClick={() => setProjectCreateOpen(true)}>
            新建项目
          </Button>
        </Space>
      </div>

      {/* Content */}
      {projectList.length === 0 ? (
        <Empty description="暂无项目" style={{ marginTop: 60 }}>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setProjectCreateOpen(true)}>
            新建项目
          </Button>
        </Empty>
      ) : projectViewMode === 'grid' ? (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
          {projectList.map(renderProjectCard)}
        </div>
      ) : (
        <Table
          dataSource={projectList}
          rowKey="_id"
          size="small"
          pagination={false}
          columns={[
            {
              title: '项目名称',
              dataIndex: 'name',
              render: (text: string, record: any) => (
                <Space>
                  <ApiOutlined style={{ color: '#1677ff' }} />
                  <a onClick={() => handleEnterProject(record)}>{text}</a>
                  <Tag color="blue">HTTP</Tag>
                </Space>
              ),
            },
            { title: '描述', dataIndex: 'description', ellipsis: true },
            {
              title: '创建时间',
              dataIndex: 'createdAt',
              render: (d: string) => d ? new Date(d).toLocaleDateString('zh-CN') : '-',
            },
            {
              title: '操作',
              render: (_: any, record: any) => (
                <Space>
                  <a onClick={() => handleEnterProject(record)}>查看</a>
                  <Popconfirm title="确定删除？" onConfirm={() => handleProjectDelete(record._id)}>
                    <a style={{ color: '#ff4d4f' }}>删除</a>
                  </Popconfirm>
                </Space>
              ),
            },
          ]}
        />
      )}
    </div>
  );

  // --- Members config ---
  const memberColumns = [
    {
      title: '成员',
      dataIndex: 'user',
      render: (user: any) => (
        <Space>
          <Avatar size="small" icon={<UserOutlined />} />
          <span>{user?.username || user?.email || '未知'}</span>
        </Space>
      ),
    },
    {
      title: '邮箱',
      dataIndex: 'user',
      render: (user: any) => user?.email || '-',
    },
    {
      title: '团队权限',
      dataIndex: 'role',
      render: (role: string, record: any) => {
        const colorMap: Record<string, string> = { owner: 'gold', admin: 'blue', member: 'green', guest: 'default' };
        const labelMap: Record<string, string> = { owner: '所有者', admin: '管理员', member: '成员', guest: '访客' };
        const memberUserId = typeof record.user === 'object' ? record.user?._id : record.user;
        const ownerId = typeof team.owner === 'object' ? (team.owner as any)._id : team.owner;
        const isOwner = ownerId === memberUserId;
        if (isOwner) return <Tag color="gold"><CrownOutlined /> 所有者</Tag>;
        return (
          <Space>
            <Tag color={colorMap[role] || 'default'}>{labelMap[role] || role}</Tag>
          </Space>
        );
      },
    },
    {
      title: '操作',
      render: (_: any, record: any) => {
        const memberUserId = typeof record.user === 'object' ? record.user?._id : record.user;
        const ownerId = typeof team.owner === 'object' ? (team.owner as any)._id : team.owner;
        const isOwner = ownerId === memberUserId;
        if (isOwner) return null;
        return (
          <Space>
            <Select
              size="small"
              value={record.role}
              style={{ width: 90 }}
              onChange={(val) => {
                const uid = typeof record.user === 'object' ? record.user?._id : record.user;
                handleRoleChange(uid, val);
              }}
              options={[
                { label: '管理员', value: 'admin' },
                { label: '成员', value: 'member' },
                { label: '访客', value: 'guest' },
              ]}
            />
                <Popconfirm title="确定移除此成员？" onConfirm={() => {
                  const uid = typeof record.user === 'object' ? record.user?._id : record.user;
                  handleRemoveMember(uid);
                }}>
                  <Button type="text" danger size="small" icon={<DeleteOutlined />} />
                </Popconfirm>
          </Space>
        );
      },
    },
  ];

  const renderMembers = () => (
    <div style={{ marginTop: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <Space>
          <Badge count={team.members?.length || 0} showZero color="#1677ff">
            <Typography.Text strong>成员</Typography.Text>
          </Badge>
          <Badge count={0} showZero color="#d9d9d9">
            <Typography.Text type="secondary">访客</Typography.Text>
          </Badge>
        </Space>
        <Button type="primary" icon={<PlusOutlined />} size="small" onClick={() => setInviteOpen(true)}>
          邀请成员
        </Button>
      </div>
      <Table
        dataSource={team.members || []}
        columns={memberColumns}
        rowKey={(r) => r.user?._id || r.user}
        pagination={false}
        size="small"
      />
    </div>
  );

  // --- Resources tab (coming soon) ---
  const renderResources = () => (
    <div style={{ marginTop: 16, display: 'flex', gap: 24 }}>
      <div style={{ width: 200, flexShrink: 0 }}>
        <Typography.Text strong style={{ display: 'block', marginBottom: 8, color: '#8c8c8c' }}>
          团队公共资源
        </Typography.Text>
        {['变量', '数据模型', '响应', '脚本', '数据库连接'].map((item) => (
          <div
            key={item}
            style={{
              padding: '6px 12px',
              borderRadius: 4,
              cursor: 'pointer',
              fontSize: 13,
              color: '#595959',
            }}
          >
            {item}
          </div>
        ))}
      </div>
      <div style={{ flex: 1 }}>
        <Empty description="选择左侧资源类型查看详情" style={{ marginTop: 40 }} />
      </div>
    </div>
  );

  // --- Activity tab (placeholder) ---
  const renderActivity = () => (
    <Empty description="暂无动态" style={{ marginTop: 40 }} />
  );

  // --- Settings tab ---
  const renderSettings = () => (
    <div style={{ marginTop: 16, maxWidth: 600 }}>
      <Card title="基本信息" size="small">
        <div style={{ marginBottom: 16 }}>
          <Typography.Text strong>团队名称</Typography.Text>
          <Input
            value={teamNameEdit}
            onChange={(e) => setTeamNameEdit(e.target.value)}
            style={{ marginTop: 4 }}
          />
        </div>
        <div style={{ marginBottom: 16 }}>
          <Typography.Text strong>团队描述</Typography.Text>
          <Input.TextArea
            value={teamDescEdit}
            onChange={(e) => setTeamDescEdit(e.target.value)}
            rows={3}
            style={{ marginTop: 4 }}
          />
        </div>
        <div style={{ marginBottom: 16 }}>
          <Typography.Text strong>团队 ID</Typography.Text>
          <Input value={teamId} disabled style={{ marginTop: 4 }} />
        </div>
        <Button type="primary" onClick={handleTeamSave} loading={saving}>
          保存
        </Button>
      </Card>
    </div>
  );

  // --- Tab config ---
  const tabItems = [
    {
      key: 'projects',
      label: '团队项目',
      children: renderProjectList(),
    },
    {
      key: 'resources',
      label: '团队资源',
      children: renderResources(),
    },
    {
      key: 'activity',
      label: '动态',
      children: renderActivity(),
    },
    {
      key: 'members',
      label: '成员/权限',
      children: renderMembers(),
    },
    {
      key: 'settings',
      label: '团队设置',
      children: renderSettings(),
    },
  ];

  return (
    <div>
      {/* Team header */}
      <div style={{ marginBottom: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 4 }}>
          <TeamOutlined style={{ fontSize: 28, color: '#722ed1' }} />
          <Typography.Title level={3} style={{ margin: 0 }}>
            {team.name}
          </Typography.Title>
          {(typeof team.owner === 'object' ? (team.owner as any)._id || team.owner : team.owner) === currentUserId && (
            <Tag icon={<CrownOutlined />} color="gold">团队所有者</Tag>
          )}
        </div>
        {team.description && (
          <Typography.Text type="secondary">{team.description}</Typography.Text>
        )}
      </div>

      {/* Tabs */}
      <Tabs activeKey={activeTab} onChange={setActiveTab} items={tabItems} />

      {/* Create project modal */}
      <Modal
        title="新建项目"
        open={projectCreateOpen}
        onOk={handleProjectCreate}
        onCancel={() => {
          setProjectCreateOpen(false);
          setProjectCreateName('');
          setProjectCreateDesc('');
        }}
        confirmLoading={projectCreating}
        okText="创建"
        cancelText="取消"
      >
        <Space direction="vertical" style={{ width: '100%' }} size="middle">
          <div>
            <Typography.Text strong>项目名称</Typography.Text>
            <Input
              placeholder="请输入项目名称"
              value={projectCreateName}
              onChange={(e) => setProjectCreateName(e.target.value)}
              style={{ marginTop: 4 }}
            />
          </div>
          <div>
            <Typography.Text strong>项目描述</Typography.Text>
            <Input.TextArea
              placeholder="请输入项目描述（可选）"
              value={projectCreateDesc}
              onChange={(e) => setProjectCreateDesc(e.target.value)}
              rows={3}
              style={{ marginTop: 4 }}
            />
          </div>
        </Space>
      </Modal>

      {/* Invite member modal */}
      <Modal
        title="邀请成员"
        open={inviteOpen}
        onOk={handleInvite}
        onCancel={() => setInviteOpen(false)}
        confirmLoading={inviting}
        okText="邀请"
        cancelText="取消"
      >
        <Space direction="vertical" style={{ width: '100%' }}>
          <Typography.Text strong>邮箱</Typography.Text>
          <Input
            placeholder="请输入成员邮箱"
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
          />
          <Typography.Text strong>权限</Typography.Text>
          <Select value={inviteRole} onChange={setInviteRole} style={{ width: '100%' }}>
            <Select.Option value="admin">管理员</Select.Option>
            <Select.Option value="member">成员</Select.Option>
            <Select.Option value="guest">访客</Select.Option>
          </Select>
        </Space>
      </Modal>
    </div>
  );
};

export default TeamPage;
