/**
 * GroupSetting - Team settings (YApi style)
 */
import React, { useEffect, useState } from 'react';
import { Form, Input, Button, Switch, message, Tag, Space } from 'antd';
import { useTeamStore } from '../../../stores/team';
import { teamApi } from '../../../services/team';

const { TextArea } = Input;

const GroupSetting: React.FC = () => {
  const { currentTeam, setCurrentTeam } = useTeamStore();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (currentTeam) {
      form.setFieldsValue({
        group_name: currentTeam.group_name || currentTeam.name || '',
        group_desc: currentTeam.group_desc || currentTeam.description || '',
        type: currentTeam.type || 'public',
      });
    }
  }, [currentTeam, form]);

  const handleSave = async (values: any) => {
    try {
      setLoading(true);
      const teamId = currentTeam?._id || currentTeam?.id;
      await teamApi.update({
        id: teamId,
        group_name: values.group_name,
        group_desc: values.group_desc,
        type: values.type ? 'public' : 'private',
      });
      message.success('保存成功');
      // Reload current team
      const res = await teamApi.get(teamId);
      setCurrentTeam(res.data);
    } catch (err: any) {
      message.error(err.response?.data?.message || '保存失败');
    } finally {
      setLoading(false);
    }
  };

  if (!currentTeam) {
    return <div style={{ padding: 24, color: '#999' }}>请先选择一个团队</div>;
  }

  return (
    <div className="group-setting-container">
      <h3 style={{ marginBottom: 24 }}>分组设置</h3>
      <Form
        form={form}
        layout="vertical"
        onFinish={handleSave}
        style={{ maxWidth: 600 }}
      >
        <Form.Item
          name="group_name"
          label="分组名称"
          rules={[{ required: true, message: '请输入分组名称' }]}
        >
          <Input placeholder="分组名称" />
        </Form.Item>

        <Form.Item
          name="group_desc"
          label="分组描述"
        >
          <TextArea
            placeholder="分组描述"
            rows={4}
          />
        </Form.Item>

        <Form.Item
          name="type"
          label="分组类型"
          valuePropName="checked"
        >
          <Switch
            checkedChildren="公开"
            unCheckedChildren="私有"
          />
        </Form.Item>

        <Form.Item>
          <Space>
            <Button
              type="primary"
              htmlType="submit"
              loading={loading}
              style={{
                background: 'linear-gradient(135deg, #6d69fe 0%, #48a0fa 100%)',
                border: 'none',
              }}
            >
              保存
            </Button>
          </Space>
        </Form.Item>
      </Form>

      <div style={{ marginTop: 48, borderTop: '1px solid #f0f0f0', paddingTop: 24 }}>
        <h4 style={{ color: '#f5222d' }}>危险操作</h4>
        <p style={{ color: '#999', fontSize: 13 }}>删除分组后数据将无法恢复</p>
        <Button
          danger
          onClick={() => {
            Modal.confirm({
              title: '确认删除',
              content: `确定要删除团队「${currentTeam.group_name || currentTeam.name}」吗？此操作不可恢复！`,
              okText: '确认删除',
              cancelText: '取消',
              onOk: async () => {
                try {
                  const teamId = currentTeam?._id || currentTeam?.id;
                  await teamApi.delete(teamId);
                  message.success('删除成功');
                  // Redirect to first available team
                  const res = await teamApi.getMyTeams();
                  const teams = res.data || [];
                  if (teams.length > 0) {
                    window.location.href = `/group/${teams[0]._id || teams[0].id}`;
                  }
                } catch (err: any) {
                  message.error(err.response?.data?.message || '删除失败');
                }
              },
            });
          }}
        >
          删除此分组
        </Button>
      </div>
    </div>
  );
};

export default GroupSetting;
