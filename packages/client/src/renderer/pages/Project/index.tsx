/**
 * Project page - Subnav + Outlet for nested routes
 */
import React, { useEffect, useMemo } from 'react';
import { useParams, useNavigate, Outlet, useLocation } from 'react-router-dom';
import { Tabs } from 'antd';
import { useProjectStore } from '../../stores/project';
import { useGroupStore } from '../../stores/group';
import { useAuthStore } from '../../stores/auth';

const ProjectPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { currProject, getProject } = useProjectStore();
  const currGroup = useGroupStore((s) => s.currGroup);
  const fetchGroupMsg = useGroupStore((s) => s.fetchGroupMsg);
  const setBreadcrumb = useAuthStore((s) => s.setBreadcrumb);

  useEffect(() => {
    if (id) {
      getProject(Number(id));
    }
  }, [id, getProject]);

  useEffect(() => {
    if (currProject) {
      fetchGroupMsg(currProject.group_id);
    }
  }, [currProject, fetchGroupMsg]);

  useEffect(() => {
    if (currGroup && currProject) {
      setBreadcrumb([
        { name: currGroup.group_name, href: `/group/${currGroup._id}` },
        { name: currProject.name },
      ]);
    }
  }, [currGroup, currProject, setBreadcrumb]);

  // Determine active tab from URL
  const activeTab = useMemo(() => {
    const path = location.pathname;
    if (path.includes('/interface')) return 'interface';
    if (path.includes('/activity')) return 'activity';
    if (path.includes('/data')) return 'data';
    if (path.includes('/members')) return 'members';
    if (path.includes('/setting')) return 'setting';
    return 'interface';
  }, [location.pathname]);

  const items = useMemo(
    () => [
      { key: 'interface', label: '接口' },
      { key: 'activity', label: '动态' },
      { key: 'data', label: '数据管理' },
      ...(currProject?.project_type !== 'private'
        ? [{ key: 'members', label: '成员管理' }]
        : []),
      { key: 'setting', label: '设置' },
    ],
    [currProject?.project_type],
  );

  if (!currProject) {
    return (
      <div style={{ padding: 40, textAlign: 'center', color: '#999' }}>
        加载中...
      </div>
    );
  }

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Tabs
        activeKey={activeTab}
        items={items}
        onChange={(key) => navigate(`/project/${id}/${key}`)}
        style={{ padding: '0 24px', background: '#fff', marginBottom: 0 }}
        tabBarStyle={{ marginBottom: 0 }}
      />
      <div style={{ flex: 1, overflow: 'auto' }}>
        <Outlet />
      </div>
    </div>
  );
};

export default ProjectPage;
