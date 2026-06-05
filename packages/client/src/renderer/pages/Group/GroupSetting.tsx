/**
 * GroupSetting - Group settings (name, description, delete)
 */
import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Form, Input, Button, message, Popconfirm, Card } from 'antd';
import { useGroupStore } from '../../stores/group';
import { usePermission } from '../../hooks/usePermission';
import { useAuthStore } from '../../stores/auth';

const { TextArea } = Input;

const GroupSetting: React.FC = () => {
  const { groupId } = useParams<{ groupId: string }>();
  const navigate = useNavigate();
  const { currGroup, fetchGroupMsg, changeGroupMsg, deleteGroup } = useGroupStore();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const user = useAuthStore((s) => s.user);
  const { isOwner } = usePermission(user?.role || '', '');

  useEffect(() => {
    if (groupId) {
      fetchGroupMsg(Number(groupId));
    }
  }, [groupId, fetchGroupMsg]);

  useEffect(() => {
    if (currGroup) {
      form.setFieldsValue({
        group_name: currGroup.group_name,
        group_desc: currGroup.group_desc,
      });
    }
  }, [currGroup, form]);

  const handleSubmit = async (values: { group_name: string; group_desc: string }) => {
    if (!groupId) return;
    setLoading(true);
    try {
      await changeGroupMsg({ id: Number(groupId), ...values });
      message.success('保存成功');
    } catch {
      // handled
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!groupId) return;
    try {
      await deleteGroup(Number(groupId));
      message.success('分组已删除');
      navigate('/group');
    } catch {
      // handled
    }
  };

  return (
    <div style={{ padding: 24, maxWidth: 600 }}>
      <Form form={form} layout="vertical" onFinish={handleSubmit}>
        <Form.Item
          name="group_name"
          label="分组名称"
          rules={[{ required: true, message: '请输入分组名称' }]}
        >
          <Input />
        </Form.Item>
        <Form.Item name="group_desc" label="分组描述">
          <TextArea rows={3} />
        </Form.Item>
        <Form.Item>
          <Button type="primary" htmlType="submit" loading={loading}>
            保存
          </Button>
        </Form.Item>
      </Form>

      {isOwner && (
        <Card title="危险区域" style={{ marginTop: 24, borderColor: '#ff4d4f' }}>
          <Popconfirm
            title="确定要删除此分组吗？此操作不可恢复！"
            onConfirm={handleDelete}
            okText="确定删除"
            cancelText="取消"
          >
            <Button danger>删除分组</Button>
          </Popconfirm>
        </Card>
      )}
    </div>
  );
};

export default GroupSetting;
