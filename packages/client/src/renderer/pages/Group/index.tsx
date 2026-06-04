/**
 * Group page - YApi style
 * Layout: Left Sider (team list) + Right Content (Tabs: projects/members/settings)
 */
import React, { useEffect, useState } from 'react';
import { Layout, Tabs, Spin, message } from 'antd';
import { useParams, useNavigate, Navigate } from 'react-router-dom';
import { teamApi } from '../../services/team';
import { useTeamStore } from '../../stores/team';
import { useAuthStore } from '../../stores/auth';
import GroupList from './GroupList';
import ProjectList from './ProjectList';
import MemberList from './MemberList';
import GroupSetting from './GroupSetting';
import GroupLog from './GroupLog';
import './Group.scss';

const { Content, Sider } = Layout;
const TabPane = Tabs.TabPane;

const GroupPage: React.FC = () => {
  const { teamId } = useParams<{ teamId: string }>();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { currentTeam, setCurrentTeam, teams, setTeams } = useTeamStore();
  const [loading, setLoading] = useState(true);

  // Load user's teams and set current team
  useEffect(() => {
    const loadTeams = async () => {
      try {
        setLoading(true);
        const res = await teamApi.getMyTeams();
        const teamList = res.data || [];
        setTeams(teamList);

        // Determine which team to show
        let targetTeamId = teamId ? parseInt(teamId) : null;
        let targetTeam = null;

        if (targetTeamId) {
          targetTeam = teamList.find((t: any) => t._id === targetTeamId || t.id === targetTeamId);
        }

        if (!targetTeam && teamList.length > 0) {
          // Redirect to first team
          targetTeam = teamList[0];
          navigate(`/group/${targetTeam._id || targetTeam.id}`, { replace: true });
        }

        if (targetTeam) {
          setCurrentTeam(targetTeam);
        }
      } catch (err: any) {
        message.error(err.response?.data?.message || '加载团队列表失败');
      } finally {
        setLoading(false);
      }
    };

    loadTeams();
  }, [teamId, navigate, setTeams, setCurrentTeam]);

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 'calc(100vh - 100px)' }}>
        <Spin size="large" />
      </div>
    );
  }

  if (!currentTeam || !teams.length) {
    return (
      <div style={{ textAlign: 'center', padding: 80, color: '#999' }}>
        暂无团队，请联系管理员创建
      </div>
    );
  }

  const userRoleInTeam = currentTeam.role || 'member';

  return (
    <div className="group-page">
      <Layout style={{ minHeight: 'calc(100vh - 64px)', background: '#f5f7fa' }}>
        <Sider
          width={250}
          style={{
            background: '#fff',
            borderRight: '1px solid #e8e8e8',
            overflow: 'auto',
          }}
        >
          <GroupList />
        </Sider>
        <Content
          style={{
            padding: '24px',
            background: '#fff',
            margin: '16px',
            borderRadius: 8,
            minHeight: 'calc(100vh - 96px)',
          }}
        >
          <Tabs type="card" className="m-tab tabs-large" style={{ height: '100%' }}>
            <TabPane tab="项目列表" key="projects">
              <ProjectList />
            </TabPane>
            {currentTeam.type === 'public' ? (
              <TabPane tab="成员列表" key="members">
                <MemberList />
              </TabPane>
            ) : null}
            {['admin', 'owner', 'guest', 'dev'].includes(userRoleInTeam) || user?.role === 'admin' ? (
              <TabPane tab="团队动态" key="logs">
                <GroupLog />
              </TabPane>
            ) : null}
            {(user?.role === 'admin' || userRoleInTeam === 'owner') &&
            currentTeam.type !== 'private' ? (
              <TabPane tab="团队设置" key="settings">
                <GroupSetting />
              </TabPane>
            ) : null}
          </Tabs>
        </Content>
      </Layout>
    </div>
  );
};

export default GroupPage;
