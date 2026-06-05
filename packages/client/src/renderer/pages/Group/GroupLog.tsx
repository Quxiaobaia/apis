/**
 * GroupLog - Activity log for a group
 */
import React, { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Timeline, Typography, Empty, Spin } from 'antd';
import dayjs from 'dayjs';
import { useNewsStore } from '../../stores/news';

const GroupLog: React.FC = () => {
  const { groupId } = useParams<{ groupId: string }>();
  const { newsData, fetchNewsData } = useNewsStore();

  useEffect(() => {
    if (groupId) {
      fetchNewsData(Number(groupId), 'group');
    }
  }, [groupId, fetchNewsData]);

  if (!newsData.list.length) {
    return <Empty description="暂无动态" style={{ paddingTop: 60 }} />;
  }

  return (
    <div style={{ padding: 24 }}>
      <Timeline
        items={newsData.list.map((item) => ({
          children: (
            <div>
              <Typography.Text strong>{item.username}</Typography.Text>
              <Typography.Text style={{ marginLeft: 8, color: '#666' }}>
                {item.content}
              </Typography.Text>
              <div>
                <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                  {dayjs.unix(item.add_time).format('YYYY-MM-DD HH:mm:ss')}
                </Typography.Text>
              </div>
            </div>
          ),
        }))}
      />
    </div>
  );
};

export default GroupLog;
