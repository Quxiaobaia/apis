/**
 * Group page - Sider + Tabs layout
 */
import React, { useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Layout, Tabs } from 'antd';
import { useGroupStore } from '../../stores/group';
import { useAuthStore } from '../../stores/auth';
import { usePermission } from '../../hooks/usePermission';
import GroupList from './GroupList';
import ProjectList from './ProjectList';
import MemberList from './MemberList';
import GroupLog from './GroupLog';
import GroupSetting from './GroupSetting';

const { Sider, Content } = Layout;

const GroupPage: React.FC = () => {
  const { groupId } = useParams<{ groupId: string }>();
  const navigate = useNavigate();
  const { currGroup, fetchGroupMsg, fetchGroupList } = useGroupStore();
  const user = useAuthStore((s) => s.user);
  const setBreadcrumb = useAuthStore((s) => s.setBreadcrumb);

  useEffect(() => {
    fetchGroupList();
  }, [fetchGroupList]);

  useEffect(() => {
    if (groupId) {
      fetchGroupMsg(Number(groupId));
    }
  }, [groupId, fetchGroupMsg]);

  useEffect(() => {
    if (currGroup) {
      setBreadcrumb([{ name: currGroup.group_name }]);
    }
  }, [currGroup, setBreadcrumb]);

  const tabItems = useMemo(
    () => [
      { key: 'projects', label: '项目列表', children: <ProjectList /> },
      ...(currGroup?.type === 'public'
        ? [{ key: 'members', label: '成员列表', children: <MemberList /> }]
        : []),
      { key: 'log', label: '分组动态', children: <GroupLog /> },
      { key: 'setting', label: '分组设置', children: <GroupSetting /> },
    ],
    [currGroup?.type],
  );

  return (
    <Layout style={{ height: '100%', background: '#f5f5f5' }}>
      <Sider
        width={200}
        style={{
          background: '#fff',
          borderRight: '1px solid #f0f0f0',
          overflow: 'auto',
        }}
      >
        <GroupList />
      </Sider>
      <Content style={{ overflow: 'auto', background: '#fff' }}>
        <Tabs
          defaultActiveKey="projects"
          items={tabItems}
          style={{ padding: '0 24px' }}
          tabBarStyle={{ marginBottom: 0 }}
        />
      </Content>
    </Layout>
  );
};

export default GroupPage;
