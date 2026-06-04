/**
 * ThemeProvider - 包裹 Ant Design ConfigProvider 实现主题切换
 */
import React, { useEffect } from 'react';
import { ConfigProvider, theme as antTheme, App as AntApp } from 'antd';
import { useThemeStore } from '../../stores/theme';

const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { mode, getThemeAlgorithm, getIsDark } = useThemeStore();

  // 监听系统主题变化（在 system 模式下）
  useEffect(() => {
    if (mode !== 'system') return;

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = () => {
      // 强制重新渲染
      useThemeStore.setState({ mode: 'system' });
    };
    mediaQuery.addEventListener('change', handler);
    return () => mediaQuery.removeEventListener('change', handler);
  }, [mode]);

  const isDark = getIsDark();

  return (
    <ConfigProvider
      theme={{
        algorithm: getThemeAlgorithm(),
        token: {
          colorPrimary: '#1677ff',
          borderRadius: 6,
        },
      }}
    >
      <div
        className={isDark ? 'theme-dark' : 'theme-light'}
        style={{
          minHeight: '100vh',
          background: isDark ? '#141414' : '#f5f5f5',
          color: isDark ? 'rgba(255,255,255,0.85)' : 'rgba(0,0,0,0.88)',
          transition: 'background 0.3s, color 0.3s',
        }}
      >
        <AntApp>{children}</AntApp>
      </div>
    </ConfigProvider>
  );
};

export default ThemeProvider;
