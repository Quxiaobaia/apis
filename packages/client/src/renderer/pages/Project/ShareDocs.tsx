/**
 * ShareDocs - Share documents page (分享文档)
 * Left: Menu, Right: Document list
 */
import React, { useState } from 'react';
import {
  Menu, Typography, Button, Table, Space, Tag, Empty,
  Modal, Input, message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  PlusOutlined, ShareAltOutlined, LinkOutlined, DeleteOutlined,
} from '@ant-design/icons';
import { useParams } from 'react-router-dom';

interface ShareDoc {
  id: string;
  name: string;
  type: string;
  status: 'published' | 'draft';
  updatedAt: string;
  url?: string;
}

const ShareDocsPage: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>();

  const [menuKey, setMenuKey] = useState('list');
  const [docs, setDocs] = useState<ShareDoc[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [newDocName, setNewDocName] = useState('');

  const handleCreateShare = () => {
    if (!newDocName.trim()) return;
    setDocs(prev => [
      ...prev,
      {
        id: Date.now().toString(),
        name: newDocName.trim(),
        type: 'OpenAPI',
        status: 'draft',
        updatedAt: new Date().toISOString(),
      },
    ]);
    setNewDocName('');
    setModalOpen(false);
    message.success('分享文档已创建');
  };

  const columns: ColumnsType<ShareDoc> = [
    {
      title: '文档名称', dataIndex: 'name', key: 'name',
      render: (text: string) => (
        <Space>
          <ShareAltOutlined style={{ color: '#1677ff' }} />
          <Typography.Text strong>{text}</Typography.Text>
        </Space>
      ),
    },
    {
      title: '类型', dataIndex: 'type', key: 'type', width: 100,
      render: (type: string) => <Tag>{type}</Tag>,
    },
    {
      title: '状态', dataIndex: 'status', key: 'status', width: 100,
      render: (status: string) => (
        <Tag color={status === 'published' ? 'success' : 'default'}>
          {status === 'published' ? '已发布' : '草稿'}
        </Tag>
      ),
    },
    {
      title: '更新时间', dataIndex: 'updatedAt', key: 'updatedAt', width: 160,
      render: (date: string) => {
        const d = new Date(date);
        return `${d.getMonth() + 1}-${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
      },
    },
    {
      title: '操作', key: 'action', width: 120,
      render: (_: any, record: ShareDoc) => (
        <Space>
          <Button type="link" size="small" icon={<LinkOutlined />} disabled={record.status !== 'published'}>
            复制链接
          </Button>
          <Button type="link" size="small" danger icon={<DeleteOutlined />}
            onClick={() => {
              setDocs(prev => prev.filter(d => d.id !== record.id));
              message.success('已删除');
            }} />
        </Space>
      ),
    },
  ];

  const menuItems = [
    { key: 'list', icon: <ShareAltOutlined />, label: '在线文档列表' },
    { key: 'publish', icon: <LinkOutlined />, label: '发布文档站' },
  ];

  const renderContent = () => {
    if (menuKey === 'list') {
      return (
        <>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
            <Typography.Title level={5} style={{ margin: 0 }}>在线文档列表</Typography.Title>
            <Button type="primary" icon={<PlusOutlined />}
              onClick={() => setModalOpen(true)}>
              新建分享
            </Button>
          </div>
          <Table
            columns={columns}
            dataSource={docs}
            rowKey="id"
            pagination={false}
            locale={{ emptyText: <Empty description={'暂无分享文档，点击"新建分享"创建'} /> }}
          />
        </>
      );
    }

    return (
      <div>
        <Typography.Title level={5}>发布文档站</Typography.Title>
        <Empty description="发布文档站功能开发中..." />
      </div>
    );
  };

  return (
    <div style={{ height: 'calc(100vh - 140px)', display: 'flex', background: '#fff' }}>
      {/* Left: Menu */}
      <div style={{
        width: 200, borderRight: '1px solid #f0f0f0',
        display: 'flex', flexDirection: 'column', flexShrink: 0,
      }}>
        <div style={{ padding: '12px 16px', borderBottom: '1px solid #f0f0f0' }}>
          <Typography.Text strong>分享文档</Typography.Text>
        </div>
        <Menu
          mode="inline"
          selectedKeys={[menuKey]}
          items={menuItems}
          onClick={({ key }) => setMenuKey(key)}
          style={{ borderRight: 'none' }}
        />
      </div>

      {/* Right: Content */}
      <div style={{ flex: 1, overflow: 'auto', padding: 24 }}>
        {renderContent()}
      </div>

      {/* Create Modal */}
      <Modal
        title="新建分享文档"
        open={modalOpen}
        onOk={handleCreateShare}
        onCancel={() => { setModalOpen(false); setNewDocName(''); }}
        okText="创建"
        cancelText="取消"
      >
        <div style={{ marginBottom: 8 }}>
          <Typography.Text strong>文档名称</Typography.Text>
          <Input
            placeholder="例如：API 接口文档 v1.0"
            value={newDocName}
            onChange={e => setNewDocName(e.target.value)}
            style={{ marginTop: 4 }}
          />
        </div>
      </Modal>
    </div>
  );
};

export default ShareDocsPage;
