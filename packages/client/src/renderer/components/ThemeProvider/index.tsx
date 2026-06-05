/**
 * ThemeProvider - ConfigProvider wrapper
 */
import React from 'react';
import { ConfigProvider, App as AntApp } from 'antd';

const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <ConfigProvider
      theme={{
        token: { colorPrimary: '#1677ff', borderRadius: 6 },
      }}
    >
      <div style={{ minHeight: '100vh', background: '#f5f5f5' }}>
        <AntApp>{children}</AntApp>
      </div>
    </ConfigProvider>
  );
};

export default ThemeProvider;
