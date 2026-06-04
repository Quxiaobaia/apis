/**
 * Activity - Project activity log page (动态)
 * Shows recent operation logs: interface changes, model changes, etc.
 */
import React, { useEffect, useState } from 'react';
import {
  Typography, Timeline, Tag, Space, Empty, Spin, Card,
  Pagination,
} from 'antd';
import {
  ApiOutlined, DatabaseOutlined, FolderOutlined, UserOutlined,
  ExperimentOutlined, ProjectOutlined, ClockCircleOutlined,
} from '@ant-design/icons';
import { useParams } from 'react-router-dom';
import request from '../../services/request';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import 'dayjs/locale/zh-cn';

dayjs.extend(relativeTime);
dayjs.locale('zh-cn');

// ─── Types ──────────────────────────────────
interface LogEntry {
  _id: string;
  type: string;
  content: string;
  data?: Record<string, unknown>;
  addTime: string;
  uid?: {
    _id: string;
    username?: string;
    email?: string;
  };
}

const TYPE_CONFIG: Record<string, { icon: React.ReactNode; color: string; label: string }> = {
  interface: { icon: <ApiOutlined />, color: 'blue', label: '接口' },
  group: { icon: <FolderOutlined />, color: 'orange', label: '分组' },
  schema: { icon: <DatabaseOutlined />, color: 'purple', label: '数据模型' },
  project: { icon: <ProjectOutlined />, color: 'green', label: '项目' },
  user: { icon: <UserOutlined />, color: 'cyan', label: '成员' },
  test: { icon: <ExperimentOutlined />, color: 'magenta', label: '测试' },
};

// ─── Component ──────────────────────────────
const ActivityPage: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>();

  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);

  useEffect(() => {
    if (projectId) loadLogs(1);
  }, [projectId]);

  const loadLogs = async (p: number) => {
    setLoading(true);
    try {
      const { data } = await request.get('/api/logs', { params: { projectId, page: p, limit: pageSize } });
      setLogs(data.data.list || []);
      setTotal(data.data.total || 0);
      setPage(p);
    } catch { /* silent */ }
    finally { setLoading(false); }
  };

  const getTimeLabel = (time: string) => {
    const d = dayjs(time);
    return d.format('YYYY-MM-DD HH:mm:ss');
  };

  return (
    <div style={{ height: 'calc(100vh - 140px)', overflow: 'auto', background: '#fff', padding: 24 }}>
      <Typography.Title level={5} style={{ marginBottom: 24 }}>
        <ClockCircleOutlined style={{ marginRight: 8 }} />
        项目动态
      </Typography.Title>

      <Spin spinning={loading}>
        {logs.length > 0 ? (
          <Card>
            <Timeline
              items={logs.map(log => {
                const cfg = TYPE_CONFIG[log.type] || TYPE_CONFIG.project;
                const user = log.uid && typeof log.uid === 'object' ? log.uid : null;
                return {
                  dot: (
                    <span style={{
                      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                      width: 24, height: 24, borderRadius: '50%', background: '#e6f4ff',
                    }}>
                      {cfg.icon}
                    </span>
                  ),
                  children: (
                    <div style={{ paddingBottom: 8 }}>
                      <Space size={8} style={{ marginBottom: 4 }}>
                        <Tag color={cfg.color}>{cfg.label}</Tag>
                        {user && (
                          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                            {user.username || user.email || '未知用户'}
                          </Typography.Text>
                        )}
                        <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                          {getTimeLabel(log.addTime)}
                        </Typography.Text>
                      </Space>
                      <div style={{ fontSize: 14 }}>
                        {log.content}
                      </div>
                    </div>
                  ),
                };
              })}
            />
            {total > pageSize && (
              <div style={{ textAlign: 'center', marginTop: 16 }}>
                <Pagination
                  current={page}
                  total={total}
                  pageSize={pageSize}
                  onChange={p => loadLogs(p)}
                  size="small"
                  showTotal={t => `共 ${t} 条`}
                />
              </div>
            )}
          </Card>
        ) : (
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description={
              <span>
                暂无动态记录<br />
                <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                  当项目成员进行接口、数据模型等操作时，这里会显示记录
                </Typography.Text>
              </span>
            }
          />
        )}
      </Spin>
    </div>
  );
};

export default ActivityPage;
