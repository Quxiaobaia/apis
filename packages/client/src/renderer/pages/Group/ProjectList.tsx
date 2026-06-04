/**
 * ProjectList - Show projects in current team (YApi style)
 */
import React, { useEffect, useState } from 'react';
import { Card, Button, Input, Row, Col, Dropdown, Menu, message, Popconfirm, Modal, Form, Typography } from 'antd';
import {
  PlusOutlined,
  SearchOutlined,
  MoreOutlined,
  TeamOutlined,
  GlobalOutlined,
  LockOutlined,
  EditOutlined,
  DeleteOutlined,
  CopyOutlined,
  ExportOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { projectApi } from '../../../services/project';
import { teamApi } from '../../../services/team';
import { useTeamStore } from '../../../stores/team';
import { useAuthStore } from '../../../stores/auth';

const { Search } = Input;
const { Paragraph } = Typography;

interface Project {
  _id?: number;
  id?: number;
  name: string;
  description?: string;
  basePath?: string;
  group_id?: number;
  uid?: number;
  role?: string;
  type?: 'public' | 'private';
  members?: any[];
  create_time?: number;
  up_time?: number;
}

const ProjectList: React.FC = () => {
  const navigate = useNavigate();
  const { currentTeam } = useTeamStore();
  const { user } = useAuthStore();
  const [projects, setProjects] = useState<Project[]>([]);
  const [filteredProjects, setFilteredProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(false);
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectDesc, setNewProjectDesc] = useState('');
  const [newProjectBasePath, setNewProjectBasePath] = useState('/');

  // Load projects for current team
  useEffect(() => {
    if (currentTeam?._id || currentTeam?.id) {
      loadProjects();
    }
  }, [currentTeam]);

  const loadProjects = async () => {
    try {
      setLoading(true);
      const teamId = currentTeam?._id || currentTeam?.id;
      const res = await projectApi.listByGroup(teamId);
      setProjects(res.data || []);
      setFilteredProjects(res.data || []);
    } catch (err: any) {
      message.error(err.response?.data?.message || '加载项目失败');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (value: string) => {
    if (!value) {
      setFilteredProjects(projects);
    } else {
      setFilteredProjects(
        projects.filter((p) => new RegExp(value, 'i').test(p.name))
      );
    }
  };

  const handleAddProject = async () => {
    if (!newProjectName.trim()) {
      message.warning('请输入项目名称');
      return;
    }
    try {
      const teamId = currentTeam?._id || currentTeam?.id;
      await projectApi.create({
        name: newProjectName,
        description: newProjectDesc,
        basePath: newProjectBasePath,
        group_id: teamId,
      });
      message.success('创建成功');
      setAddModalVisible(false);
      setNewProjectName('');
      setNewProjectDesc('');
      setNewProjectBasePath('/');
      loadProjects();
    } catch (err: any) {
      message.error(err.response?.data?.message || '创建失败');
    }
  };

  const handleDeleteProject = async (project: Project) => {
    try {
      const id = project._id || project.id;
      await projectApi.delete(id);
      message.success('删除成功');
      loadProjects();
    } catch (err: any) {
      message.error(err.response?.data?.message || '删除失败');
    }
  };

  const getColor = (name: string) => {
    const colors = ['#1890ff', '#52c41a', '#faad14', '#f5222d', '#722ed1', '#13c2c2', '#eb2f96'];
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    return colors[Math.abs(hash) % colors.length];
  };

  const getInitial = (name: string) => name?.charAt(0)?.toUpperCase() || '?';

  const moreMenu = (project: Project) => (
    <Menu
      items={[
        {
          key: 'edit',
          icon: <EditOutlined />,
          label: '编辑',
        },
        {
          key: 'copy',
          icon: <CopyOutlined />,
          label: '复制',
        },
        {
          key: 'export',
          icon: <ExportOutlined />,
          label: '导出',
        },
        {
          type: 'divider',
        },
        {
          key: 'delete',
          icon: <DeleteOutlined />,
          label: '删除',
          danger: true,
          onClick: (e) => {
            e.domEvent.stopPropagation();
            handleDeleteProject(project);
          },
        },
      ]}
    />
  );

  return (
    <div className="project-list-container">
      {/* Toolbar */}
      <div className="project-list-toolbar">
        <div className="project-list-toolbar-left">
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => setAddModalVisible(true)}
            style={{
              background: 'linear-gradient(135deg, #6d69fe 0%, #48a0fa 100%)',
              border: 'none',
            }}
          >
            新建项目
          </Button>
        </div>
        <div className="project-list-toolbar-right">
          <Input
            placeholder="搜索项目"
            prefix={<SearchOutlined style={{ color: '#bfbfbf' }} />}
            onChange={(e) => handleSearch(e.target.value)}
            style={{ width: 220 }}
            allowClear
          />
        </div>
      </div>

      {/* Project Cards Grid */}
      <div className="project-list-grid">
        {filteredProjects.map((project) => (
          <Card
            key={project._id || project.id}
            className="project-card"
            hoverable
            onClick={() => {
              const id = project._id || project.id;
              navigate(`/projects/${id}/apis`);
            }}
            actions={[
              <Dropdown overlay={moreMenu(project)} trigger={['click']}>
                <MoreOutlined
                  onClick={(e) => e.stopPropagation()}
                />
              </Dropdown>,
            ]}
          >
            <div className="project-card-content">
              <div
                className="project-card-icon"
                style={{ background: getColor(project.name) }}
              >
                {getInitial(project.name)}
              </div>
              <div className="project-card-info">
                <div className="project-card-name">{project.name}</div>
                <div className="project-card-desc">
                  {project.description || '暂无描述'}
                </div>
                <div className="project-card-meta">
                  {project.type === 'private' ? (
                    <LockOutlined style={{ color: '#999', fontSize: 12 }} />
                  ) : (
                    <GlobalOutlined style={{ color: '#52c41a', fontSize: 12 }} />
                  )}
                  <span style={{ marginLeft: 4, color: '#999', fontSize: 12 }}>
                    {project.basePath || '/'}
                  </span>
                </div>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Add Project Modal */}
      <Modal
        title="新建项目"
        open={addModalVisible}
        onOk={handleAddProject}
        onCancel={() => {
          setAddModalVisible(false);
          setNewProjectName('');
          setNewProjectDesc('');
          setNewProjectBasePath('/');
        }}
        okText="创建"
        cancelText="取消"
        okButtonProps={{
          style: {
            background: 'linear-gradient(135deg, #6d69fe 0%, #48a0fa 100%)',
            border: 'none',
          },
        }}
      >
        <div style={{ padding: '16px 0' }}>
          <div style={{ marginBottom: 16 }}>
            <label>项目名称 <span style={{ color: '#f5222d' }}>*</span></label>
            <Input
              value={newProjectName}
              onChange={(e) => setNewProjectName(e.target.value)}
              placeholder="请输入项目名称"
              style={{ marginTop: 4 }}
            />
          </div>
          <div style={{ marginBottom: 16 }}>
            <label>项目描述</label>
            <Input.TextArea
              value={newProjectDesc}
              onChange={(e) => setNewProjectDesc(e.target.value)}
              placeholder="请输入项目描述"
              rows={3}
              style={{ marginTop: 4 }}
            />
          </div>
          <div>
            <label>Base Path</label>
            <Input
              value={newProjectBasePath}
              onChange={(e) => setNewProjectBasePath(e.target.value)}
              placeholder="/"
              style={{ marginTop: 4 }}
            />
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default ProjectList;
