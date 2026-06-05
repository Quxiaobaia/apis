/**
 * InterfaceMenu - Left tree menu showing API categories and endpoints
 */
import React, { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Tree, Spin, Empty } from 'antd';
import type { DataNode } from 'antd/es/tree';
import { useInterfaceStore } from '../../../stores/interface';
import { METHOD_COLOR } from '../../../types/constants';

const InterfaceMenu: React.FC = () => {
  const { id, actionId } = useParams<{ id: string; actionId?: string }>();
  const navigate = useNavigate();
  const { list, fetchInterfaceListMenu } = useInterfaceStore();

  useEffect(() => {
    if (id) {
      fetchInterfaceListMenu(Number(id));
    }
  }, [id, fetchInterfaceListMenu]);

  if (!list.length) {
    return (
      <div style={{ textAlign: 'center', padding: 20 }}>
        <Spin size="small" />
      </div>
    );
  }

  // Build tree data from interface categories
  const treeData: DataNode[] = list.map((cat) => ({
    key: `cat_${cat._id}`,
    title: cat.name,
    children: (cat as unknown as { list?: Array<{ _id: number; title: string; method: string }> }).list?.map(
      (item) => ({
        key: String(item._id),
        title: (
          <span>
            <span
              style={{
                color: METHOD_COLOR[item.method] || '#999',
                fontWeight: 600,
                fontSize: 12,
                marginRight: 8,
              }}
            >
              {item.method}
            </span>
            {item.title}
          </span>
        ),
        isLeaf: true,
      }),
    ),
  }));

  return (
    <Tree.DirectoryTree
      treeData={treeData}
      selectedKeys={actionId ? [actionId] : []}
      onSelect={(keys) => {
        const key = keys[0] as string;
        if (key?.startsWith('cat_')) {
          navigate(`/project/${id}/interface/api/${key}`);
        } else if (key) {
          navigate(`/project/${id}/interface/api/${key}`);
        }
      }}
      style={{ padding: '8px 0' }}
    />
  );
};

export default InterfaceMenu;
