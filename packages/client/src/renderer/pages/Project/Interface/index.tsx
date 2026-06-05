/**
 * Interface page - Left menu tree + right content area
 */
import React, { useEffect } from 'react';
import { useParams, useNavigate, Outlet, useLocation } from 'react-router-dom';
import { Layout, Tabs } from 'antd';
import { ApiOutlined, ExperimentOutlined } from '@ant-design/icons';
import { useInterfaceStore } from '../../../stores/interface';
import { useInterfaceColStore } from '../../../stores/interfaceCol';
import InterfaceMenu from './InterfaceMenu';
import InterfaceColMenu from './InterfaceCol/InterfaceColMenu';

const { Sider, Content } = Layout;

const InterfacePage: React.FC = () => {
  const { id, action } = useParams<{ id: string; action: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const fetchInterfaceListMenu = useInterfaceStore((s) => s.fetchInterfaceListMenu);
  const fetchInterfaceColList = useInterfaceColStore((s) => s.fetchInterfaceColList);

  useEffect(() => {
    if (id) {
      fetchInterfaceListMenu(Number(id));
      fetchInterfaceColList(Number(id));
    }
  }, [id, fetchInterfaceListMenu, fetchInterfaceColList]);

  // Determine active tab from URL
  const isColView = location.pathname.includes('/interface/col') || location.pathname.includes('/interface/case');
  const activeTab = isColView ? 'col' : 'api';

  return (
    <Layout style={{ height: '100%', background: '#f5f5f5' }}>
      <Sider
        width={260}
        style={{
          background: '#fff',
          borderRight: '1px solid #f0f0f0',
          overflow: 'auto',
        }}
      >
        <Tabs
          activeKey={activeTab}
          size="small"
          items={[
            {
              key: 'api',
              label: (
                <span>
                  <ApiOutlined /> 接口列表
                </span>
              ),
              children: <InterfaceMenu />,
            },
            {
              key: 'col',
              label: (
                <span>
                  <ExperimentOutlined /> 测试集合
                </span>
              ),
              children: <InterfaceColMenu />,
            },
          ]}
          onChange={(key) => {
            if (key === 'col') {
              navigate(`/project/${id}/interface/col`);
            } else {
              navigate(`/project/${id}/interface/api`);
            }
          }}
          tabBarStyle={{ marginBottom: 0, padding: '0 8px' }}
        />
      </Sider>
      <Content style={{ overflow: 'auto', background: '#fff' }}>
        <Outlet />
      </Content>
    </Layout>
  );
};

export default InterfacePage;
