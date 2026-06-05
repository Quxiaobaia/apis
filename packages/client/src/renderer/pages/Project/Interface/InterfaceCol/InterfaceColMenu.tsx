/**
 * InterfaceColMenu - Left tree menu for test collections
 */
import React, { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Tree, Spin, Button, message, Popconfirm } from 'antd';
import { PlusOutlined, DeleteOutlined } from '@ant-design/icons';
import type { DataNode } from 'antd/es/tree';
import { useInterfaceColStore } from '../../../../stores/interfaceCol';

const InterfaceColMenu: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { interfaceColList, fetchInterfaceColList } = useInterfaceColStore();

  useEffect(() => {
    if (id) {
      fetchInterfaceColList(Number(id));
    }
  }, [id, fetchInterfaceColList]);

  const treeData: DataNode[] = interfaceColList.map((col) => ({
    key: `col_${col._id}`,
    title: col.name,
    isLeaf: true,
  }));

  return (
    <div>
      <div style={{ padding: '8px 12px' }}>
        <Button
          type="dashed"
          size="small"
          icon={<PlusOutlined />}
          block
          onClick={() => navigate(`/project/${id}/interface/col/add`)}
        >
          添加测试集合
        </Button>
      </div>
      <Tree.DirectoryTree
        treeData={treeData}
        onSelect={(keys) => {
          const key = keys[0] as string;
          if (key?.startsWith('col_')) {
            navigate(`/project/${id}/interface/col/${key.replace('col_', '')}`);
          }
        }}
        style={{ padding: '0 8px' }}
      />
    </div>
  );
};

export default InterfaceColMenu;
