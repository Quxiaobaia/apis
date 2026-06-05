/**
 * Login page - YApi style with LDAP support
 */
import React, { useEffect, useState } from 'react';
import { Form, Input, Button, Tabs, Switch, Space, message } from 'antd';
import { MailOutlined, LockOutlined, UserOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../stores/auth';

const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    login,
    loginLdap,
    register,
    canRegister,
    setCanRegister,
    isLDAP,
    loginWrapActiveKey,
    setLoginWrapActiveKey,
  } = useAuthStore();
  const [loginForm] = Form.useForm();
  const [registerForm] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [ldapEnabled, setLdapEnabled] = useState(false);

  useEffect(() => {
    // Check auth status on mount
    useAuthStore.getState().checkLoginStatus().then(() => {
      if (useAuthStore.getState().isAuthenticated) {
        navigate('/group', { replace: true });
      }
    });
  }, [navigate]);

  const handleLogin = async (values: { email: string; password: string }) => {
    try {
      setLoading(true);
      if (ldapEnabled) {
        await loginLdap(values);
      } else {
        await login(values);
      }
      message.success('登录成功');
      navigate('/group');
    } catch {
      // Error handled by request interceptor
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (values: {
    email: string;
    username: string;
    password: string;
    confirm: string;
  }) => {
    if (values.password !== values.confirm) {
      message.error('两次输入的密码不一致');
      return;
    }
    try {
      setLoading(true);
      await register({
        email: values.email,
        username: values.username,
        password: values.password,
      });
      message.success('注册成功');
      navigate('/group');
    } catch {
      // Error handled by request interceptor
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        height: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(circle at 20% 80%, rgba(255,255,255,0.08) 0%, transparent 50%)',
          pointerEvents: 'none',
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(circle at 80% 20%, rgba(255,255,255,0.05) 0%, transparent 50%)',
          pointerEvents: 'none',
        }}
      />

      <div
        style={{
          position: 'relative',
          zIndex: 1,
          width: '100%',
          maxWidth: 420,
          padding: '0 16px',
        }}
      >
        <div
          style={{
            background: '#fff',
            borderRadius: 8,
            padding: '0 32px 32px',
            boxShadow: '0 8px 40px rgba(0,0,0,0.12)',
            position: 'relative',
          }}
        >
          {/* Logo circle */}
          <div
            style={{
              position: 'absolute',
              left: '50%',
              top: 0,
              transform: 'translate(-50%, -50%)',
              width: 72,
              height: 72,
              borderRadius: '50%',
              background: 'linear-gradient(-20deg, #21d4fd 0%, #b721ff 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 12px rgba(50,50,93,0.11), 0 1px 3px rgba(0,0,0,0.08)',
            }}
          >
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="10" stroke="#fff" strokeWidth="1.5" fill="none" />
              <path d="M8 12h8M12 8v8" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </div>

          <div style={{ textAlign: 'center', paddingTop: 48, marginBottom: 4 }}>
            <span
              style={{
                fontSize: 32,
                fontWeight: 200,
                color: '#2e2e5a',
                letterSpacing: 2,
              }}
            >
              YAPI
            </span>
          </div>

          <Tabs
            centered
            activeKey={loginWrapActiveKey}
            onChange={setLoginWrapActiveKey}
            style={{ marginTop: 8 }}
            tabBarStyle={{ borderBottom: 'none', marginBottom: 0 }}
            items={[
              {
                key: '1',
                label: '登录',
                children: (
                  <Form
                    form={loginForm}
                    onFinish={handleLogin}
                    layout="vertical"
                    style={{ marginTop: 16 }}
                  >
                    {/* LDAP Toggle */}
                    <div style={{ marginBottom: 16, textAlign: 'center' }}>
                      <Space>
                        <span style={{ fontSize: 13, color: '#999' }}>LDAP</span>
                        <Switch
                          size="small"
                          checked={ldapEnabled}
                          onChange={setLdapEnabled}
                        />
                      </Space>
                    </div>

                    <Form.Item
                      name="email"
                      rules={
                        ldapEnabled
                          ? [{ required: true, message: '请输入LDAP账号!' }]
                          : [
                              { required: true, message: '请输入邮箱!' },
                              { type: 'email', message: '请输入正确的邮箱!' },
                            ]
                      }
                    >
                      <Input
                        prefix={
                          <MailOutlined style={{ fontSize: 13, color: '#bfbfbf' }} />
                        }
                        placeholder={ldapEnabled ? 'LDAP Account' : 'Email'}
                        size="large"
                        style={{ height: 42 }}
                      />
                    </Form.Item>

                    <Form.Item
                      name="password"
                      rules={[{ required: true, message: '请输入密码!' }]}
                    >
                      <Input.Password
                        prefix={
                          <LockOutlined style={{ fontSize: 13, color: '#bfbfbf' }} />
                        }
                        placeholder="Password"
                        size="large"
                        style={{ height: 42 }}
                      />
                    </Form.Item>

                    <Form.Item style={{ marginTop: 8 }}>
                      <Button
                        type="primary"
                        htmlType="submit"
                        block
                        size="large"
                        loading={loading}
                        style={{
                          height: 42,
                          background:
                            'linear-gradient(135deg, #6d69fe 0%, #48a0fa 100%)',
                          border: 'none',
                          marginTop: 8,
                        }}
                      >
                        登录
                      </Button>
                    </Form.Item>
                  </Form>
                ),
              },
              {
                key: '2',
                label: '注册',
                disabled: !canRegister,
                children: canRegister ? (
                  <Form
                    form={registerForm}
                    onFinish={handleRegister}
                    layout="vertical"
                    style={{ marginTop: 16 }}
                  >
                    <Form.Item
                      name="username"
                      rules={[{ required: true, message: '请输入用户名!' }]}
                    >
                      <Input
                        prefix={
                          <UserOutlined style={{ fontSize: 13, color: '#bfbfbf' }} />
                        }
                        placeholder="Username"
                        size="large"
                        style={{ height: 42 }}
                      />
                    </Form.Item>
                    <Form.Item
                      name="email"
                      rules={[
                        { required: true, message: '请输入邮箱!' },
                        { type: 'email', message: '请输入正确的邮箱!' },
                      ]}
                    >
                      <Input
                        prefix={
                          <MailOutlined style={{ fontSize: 13, color: '#bfbfbf' }} />
                        }
                        placeholder="Email"
                        size="large"
                        style={{ height: 42 }}
                      />
                    </Form.Item>
                    <Form.Item
                      name="password"
                      rules={[
                        { required: true, message: '请输入密码!' },
                        { min: 8, message: '密码至少8位!' },
                      ]}
                    >
                      <Input.Password
                        prefix={
                          <LockOutlined style={{ fontSize: 13, color: '#bfbfbf' }} />
                        }
                        placeholder="Password"
                        size="large"
                        style={{ height: 42 }}
                      />
                    </Form.Item>
                    <Form.Item
                      name="confirm"
                      rules={[
                        { required: true, message: '请再次输入密码!' },
                        ({ getFieldValue }) => ({
                          validator(_, value) {
                            if (!value || getFieldValue('password') === value)
                              return Promise.resolve();
                            return Promise.reject(new Error('两次输入的密码不一致!'));
                          },
                        }),
                      ]}
                    >
                      <Input.Password
                        prefix={
                          <LockOutlined style={{ fontSize: 13, color: '#bfbfbf' }} />
                        }
                        placeholder="Confirm Password"
                        size="large"
                        style={{ height: 42 }}
                      />
                    </Form.Item>
                    <Form.Item style={{ marginTop: 8 }}>
                      <Button
                        type="primary"
                        htmlType="submit"
                        block
                        size="large"
                        loading={loading}
                        style={{
                          height: 42,
                          background:
                            'linear-gradient(135deg, #6d69fe 0%, #48a0fa 100%)',
                          border: 'none',
                          marginTop: 8,
                        }}
                      >
                        注册
                      </Button>
                    </Form.Item>
                  </Form>
                ) : (
                  <div
                    style={{
                      minHeight: 200,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#999',
                    }}
                  >
                    管理员已禁止注册，请联系管理员
                  </div>
                ),
              },
            ]}
          />
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
