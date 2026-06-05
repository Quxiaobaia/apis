/**
 * User Profile page - View/edit user profile, change password, upload avatar
 * Route: /user/profile/:uid
 */
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Card,
  Form,
  Input,
  Select,
  Button,
  Avatar,
  Upload,
  Popconfirm,
  message,
  Empty,
  Spin,
  Tag,
} from 'antd';
import { SaveOutlined, UploadOutlined, DeleteOutlined, LockOutlined } from '@ant-design/icons';
import { useAuthStore } from '../../../stores/auth';
import { authApi } from '../../../services/auth';

const ROLE_LABELS: Record<string, string> = {
  admin: '管理员',
  owner: '创建者',
  dev: '开发者',
  guest: '访客',
  member: '成员',
};

const ROLE_COLORS: Record<string, string> = {
  admin: 'red',
  owner: 'gold',
  dev: 'blue',
  guest: 'green',
  member: 'default',
};

interface ProfileData {
  _id: number;
  email: string;
  username: string;
  role: string;
  type: string;
  study: boolean;
  add_time?: number;
}

const ProfilePage: React.FC = () => {
  const { uid } = useParams<{ uid: string }>();
  const navigate = useNavigate();
  const currentUser = useAuthStore((s) => s.user);
  const isAdmin = currentUser?.role === 'admin';

  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [avatarVersion, setAvatarVersion] = useState(0);

  // Password form
  const [pwdForm] = Form.useForm();
  const [changingPwd, setChangingPwd] = useState(false);

  // Profile edit form
  const [form] = Form.useForm();

  const targetUid = Number(uid);
  const isSelf = currentUser?._id === targetUid;
  const canEdit = isSelf || isAdmin;

  // Fetch profile data
  const fetchProfile = async () => {
    if (!uid) return;
    setLoading(true);
    try {
      const res = await authApi.getUserInfo(targetUid);
      if (res.data) {
        const d = res.data;
        setProfile({
          _id: d._id,
          email: d.email,
          username: d.username,
          role: d.role,
          type: d.type,
          study: d.study,
          add_time: d.add_time,
        });
        form.setFieldsValue({
          username: d.username,
          email: d.email,
          role: d.role,
        });
        setAvatarVersion((v) => v + 1);
      }
    } catch {
      /* handled by interceptor */
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, [uid]);

  // Save profile changes
  const handleSave = async () => {
    const values = await form.validateFields();
    setSaving(true);
    try {
      await authApi.updateUser(targetUid, values);
      message.success('保存成功');
      fetchProfile();
    } catch {
      /* handled */
    } finally {
      setSaving(false);
    }
  };

  // Change password (self only)
  const handleChangePassword = async () => {
    const values = await pwdForm.validateFields();
    if (values.password !== values.confirmPassword) {
      message.error('两次输入的密码不一致');
      return;
    }
    setChangingPwd(true);
    try {
      await authApi.changePassword({
        uid: targetUid,
        old_password: values.oldPassword,
        password: values.password,
      });
      message.success('密码修改成功');
      pwdForm.resetFields();
    } catch {
      /* handled */
    } finally {
      setChangingPwd(false);
    }
  };

  // Delete user (admin only, not self)
  const handleDelete = async () => {
    setDeleting(true);
    try {
      await authApi.deleteUser(targetUid);
      message.success('用户已删除');
      navigate('/user/list');
    } catch {
      /* handled */
    } finally {
      setDeleting(false);
    }
  };

  // Avatar upload - read file as base64 and send basecode
  const handleBeforeUpload = (file: File) => {
    const isJPG = file.type === 'image/jpeg';
    const isPNG = file.type === 'image/png';
    if (!isJPG && !isPNG) {
      message.error('图片的格式只能为 jpg、png！');
      return false;
    }
    const isLt200K = file.size / 1024 < 200;
    if (!isLt200K) {
      message.error('图片必须小于 200kb!');
      return false;
    }

    const reader = new FileReader();
    reader.addEventListener('load', () => {
      const basecode = reader.result as string;
      authApi
        .uploadAvatar(basecode)
        .then(() => {
          message.success('头像更新成功');
          setAvatarVersion((v) => v + 1);
        })
        .catch(() => {
          message.error('头像上传失败');
        });
    });
    reader.readAsDataURL(file);
    return false;
  };

  if (loading || !profile) {
    return (
      <div style={{ padding: 24, textAlign: 'center', paddingTop: 80 }}>
        <Spin size="large" />
      </div>
    );
  }

  // Permission check: admin can view all, others can only view self
  if (!isSelf && !isAdmin) {
    return (
      <div style={{ padding: 24 }}>
        <Empty description="无权查看该用户资料" />
      </div>
    );
  }

  const avatarSrc = profile
    ? `${authApi.getAvatarUrl(profile._id)}&_t=${avatarVersion}`
    : undefined;

  return (
    <div style={{ padding: 24, maxWidth: 800 }}>
      {/* Basic Info Card */}
      <Card
        title="基本信息"
        extra={
          canEdit ? (
            <Button type="primary" icon={<SaveOutlined />} loading={saving} onClick={handleSave}>
              保存
            </Button>
          ) : null
        }
      >
        <div style={{ display: 'flex', gap: 24, marginBottom: 24 }}>
          {/* Avatar */}
          <div style={{ textAlign: 'center' }}>
            <Avatar
              src={avatarSrc}
              size={100}
              style={{ marginBottom: 12, backgroundColor: '#1677ff' }}
            >
              {profile.username[0]?.toUpperCase() || '?'}
            </Avatar>
            {isSelf && (
              <Upload
                showUploadList={false}
                beforeUpload={handleBeforeUpload}
                accept="image/*"
              >
                <Button icon={<UploadOutlined />} size="small" style={{ display: 'block', margin: '8px auto 0' }}>
                  上传头像
                </Button>
              </Upload>
            )}
          </div>

          {/* Form */}
          <div style={{ flex: 1 }}>
            <Form form={form} layout="vertical">
              <Form.Item name="username" label="用户名" rules={[{ required: true, message: '请输入用户名' }]}>
                <Input disabled={!canEdit} />
              </Form.Item>
              <Form.Item name="email" label="邮箱" rules={[{ required: true, message: '请输入邮箱' }]}>
                <Input disabled={!canEdit} />
              </Form.Item>
              {isAdmin && !isSelf ? (
                <Form.Item name="role" label="角色">
                  <Select
                    options={[
                      { value: 'admin', label: '管理员' },
                      { value: 'dev', label: '开发者' },
                      { value: 'guest', label: '访客' },
                    ]}
                    onChange={async (val) => {
                      await authApi.updateUser(targetUid, { role: val });
                      message.success('角色已更新');
                      fetchProfile();
                    }}
                  />
                </Form.Item>
              ) : (
                <Form.Item label="角色">
                  <Tag color={ROLE_COLORS[profile.role] || 'default'}>
                    {ROLE_LABELS[profile.role] || profile.role}
                  </Tag>
                </Form.Item>
              )}
              <Form.Item label="账号类型">
                <Tag>{profile.type === 'site' ? '站内账号' : '第三方账号'}</Tag>
              </Form.Item>
            </Form>
          </div>
        </div>
      </Card>

      {/* Password Card (self only) */}
      {isSelf && (
        <Card title="修改密码" style={{ marginTop: 16 }}>
          <Form form={pwdForm} layout="vertical" style={{ maxWidth: 400 }}>
            <Form.Item
              name="oldPassword"
              label="当前密码"
              rules={[{ required: true, message: '请输入当前密码' }]}
            >
              <Input.Password placeholder="请输入当前密码" />
            </Form.Item>
            <Form.Item
              name="password"
              label="新密码"
              rules={[
                { required: true, message: '请输入新密码' },
                { min: 6, message: '密码长度至少6位' },
              ]}
            >
              <Input.Password placeholder="请输入新密码" />
            </Form.Item>
            <Form.Item
              name="confirmPassword"
              label="确认新密码"
              rules={[{ required: true, message: '请再次输入新密码' }]}
            >
              <Input.Password placeholder="请再次输入新密码" />
            </Form.Item>
            <Form.Item>
              <Button
                type="primary"
                icon={<LockOutlined />}
                loading={changingPwd}
                onClick={handleChangePassword}
              >
                修改密码
              </Button>
            </Form.Item>
          </Form>
        </Card>
      )}

      {/* Admin Actions Card (admin viewing others) */}
      {isAdmin && !isSelf && (
        <Card
          title="管理员操作"
          style={{ marginTop: 16, border: '1px solid #ff4d4f' }}
        >
          <p style={{ color: '#999' }}>此操作不可逆，将永久删除该用户及其所有项目数据。</p>
          <Popconfirm
            title="确定要删除该用户吗？"
            description="删除后无法恢复！"
            onConfirm={handleDelete}
            okText="确定删除"
            cancelText="取消"
            okButtonProps={{ danger: true, loading: deleting }}
          >
            <Button danger icon={<DeleteOutlined />} loading={deleting}>
              删除用户
            </Button>
          </Popconfirm>
        </Card>
      )}
    </div>
  );
};

export default ProfilePage;
