/**
 * GroupList - Left sidebar group list for Group page
 */
import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Menu } from 'antd';
import { FolderOutlined, PlusOutlined } from '@ant-design/icons';
import { useGroupStore } from '../../stores/group';

const GroupList: React.FC = () => {
  const navigate = useNavigate();
  const { groupId } = useParams<{ groupId: string }>();
  const groupList = useGroupStore((s) => s.groupList);

  const items = groupList.map((g) => ({
    key: String(g._id),
    icon: <FolderOutlined />,
    label: g.group_name,
  }));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div
        style={{
          padding: '12px 16px',
          fontWeight: 600,
          fontSize: 14,
          color: '#333',
          borderBottom: '1px solid #f0f0f0',
        }}
      >
        分组列表
      </div>
      <Menu
        mode="inline"
        selectedKeys={groupId ? [groupId] : []}
        items={items}
        onClick={({ key }) => navigate(`/group/${key}`)}
        style={{ borderRight: 'none', flex: 1, overflow: 'auto' }}
      />
    </div>
  );
};

export default GroupList;
