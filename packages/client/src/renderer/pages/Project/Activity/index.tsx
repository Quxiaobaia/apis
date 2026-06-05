/**
 * Project Activity page - Activity log for a project
 */
import React, { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Timeline, Typography, Empty } from 'antd';
import dayjs from 'dayjs';
import { useNewsStore } from '../../../stores/news';

const ActivityPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { newsData, fetchNewsData } = useNewsStore();

  useEffect(() => {
    if (id) {
      fetchNewsData(Number(id), 'project');
    }
  }, [id, fetchNewsData]);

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

export default ActivityPage;
