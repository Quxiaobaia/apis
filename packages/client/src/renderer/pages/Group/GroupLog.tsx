/**
 * GroupLog - Team activity log (YApi style)
 */
import React, { useEffect, useState } from 'react';
import { Timeline, Spin, Empty, Tag } from 'antd';
import { ClockCircleOutlined, PlusOutlined, EditOutlined, DeleteOutlined, UserOutlined } from '@ant-design/icons';
import { useTeamStore } from '../../../stores/team';
import { teamApi } from '../../../services/team';

interface LogItem {
  _id: number;
  uid: number;
  username: string;
  type: string;
  content: string;
  add_time: number;
}

const typeIconMap: Record<string, React.ReactNode> = {
  add: <PlusOutlined style={{ color: '#52c41a' }} />,
  update: <EditOutlined style={{ color: '#1890ff' }} />,
  delete: <DeleteOutlined style={{ color: '#f5222d' }} />,
  member: <UserOutlined style={{ color: '#722ed1' }} />,
};

const typeColorMap: Record<string, string> = {
  add: 'green',
  update: 'blue',
  delete: 'red',
  member: 'purple',
};

const GroupLog: React.FC = () => {
  const { currentTeam } = useTeamStore();
  const [logs, setLogs] = useState<LogItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  useEffect(() => {
    if (currentTeam?._id || currentTeam?.id) {
      loadLogs(1);
    }
  }, [currentTeam]);

  const loadLogs = async (pageNum: number) => {
    try {
      setLoading(true);
      const teamId = currentTeam?._id || currentTeam?.id;
      const res = await teamApi.getLogs(teamId, pageNum, 20);
      const newLogs = res.data?.list || [];
      if (pageNum === 1) {
        setLogs(newLogs);
      } else {
        setLogs((prev) => [...prev, ...newLogs]);
      }
      setHasMore(newLogs.length >= 20);
      setPage(pageNum);
    } catch (err: any) {
      // YApi may not have this API yet, show empty
      setLogs([]);
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp * 1000);
    return date.toLocaleString('zh-CN');
  };

  if (!currentTeam) {
    return <Empty description="请先选择团队" />;
  }

  return (
    <div className="group-log-container">
      <h3 style={{ marginBottom: 24 }}>团队动态</h3>
      {logs.length === 0 && !loading ? (
        <Empty description="暂无动态" />
      ) : (
        <Timeline
          items={logs.map((log) => ({
            dot: typeIconMap[log.type] || <ClockCircleOutlined />,
            children: (
              <div>
                <div style={{ marginBottom: 4 }}>
                  <Tag color={typeColorMap[log.type] || 'default'}>{log.type}</Tag>
                  <span style={{ fontWeight: 500 }}>{log.username}</span>
                  <span style={{ color: '#999', fontSize: 12, marginLeft: 8 }}>
                    {formatTime(log.add_time)}
                  </span>
                </div>
                <div style={{ color: '#666' }}>{log.content}</div>
              </div>
            ),
          }))}
        />
      )}
      {loading && (
        <div style={{ textAlign: 'center', padding: 24 }}>
          <Spin />
        </div>
      )}
      {hasMore && !loading && (
        <div style={{ textAlign: 'center', padding: 16 }}>
          <Button onClick={() => loadLogs(page + 1)}>加载更多</Button>
        </div>
      )}
    </div>
  );
};

export default GroupLog;
