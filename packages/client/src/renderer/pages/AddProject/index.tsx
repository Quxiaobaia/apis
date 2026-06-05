/**
 * AddProject page - Create a new project
 */
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Form, Input, Select, Button, Space, message, Card } from 'antd';
import { useProjectStore } from '../../stores/project';
import { useGroupStore } from '../../stores/group';
import { useAuthStore } from '../../stores/auth';
import { PROJECT_COLOR } from '../../types/constants';

const AddProjectPage: React.FC = () => {
  const navigate = useNavigate();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const { addProject } = useProjectStore();
  const { groupList, fetchGroupList } = useGroupStore();
  const setBreadcrumb = useAuthStore((s) => s.setBreadcrumb);

  useEffect(() => {
    fetchGroupList();
    setBreadcrumb([{ name: '新建项目' }]);
  }, [fetchGroupList, setBreadcrumb]);

  const handleSubmit = async (values: {
    name: string;
    basepath: string;
    group_id: number;
    desc?: string;
    color?: string;
  }) => {
    setLoading(true);
    try {
      await addProject({
        name: values.name,
        basepath: values.basepath,
        group_id: values.group_id,
        desc: values.desc,
        color: values.color,
        project_type: 'private',
      });
      message.success('项目创建成功');
      navigate('/group');
    } catch {
      // handled by interceptor
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: 24, maxWidth: 600, margin: '0 auto' }}>
      <Card title="新建项目">
        <Form form={form} layout="vertical" onFinish={handleSubmit}>
          <Form.Item
            name="name"
            label="项目名称"
            rules={[{ required: true, message: '请输入项目名称' }]}
          >
            <Input placeholder="请输入项目名称" />
          </Form.Item>

          <Form.Item
            name="basepath"
            label="基本路径"
            rules={[{ required: true, message: '请输入基本路径' }]}
          >
            <Input placeholder="例如：/api/v1" />
          </Form.Item>

          <Form.Item
            name="group_id"
            label="所属分组"
            rules={[{ required: true, message: '请选择分组' }]}
          >
            <Select
              placeholder="请选择分组"
              options={groupList.map((g) => ({
                value: g._id,
                label: g.group_name,
              }))}
            />
          </Form.Item>

          <Form.Item name="color" label="项目颜色">
            <Select
              placeholder="选择颜色"
              allowClear
              options={Object.entries(PROJECT_COLOR).map(([key, val]) => ({
                value: key,
                label: (
                  <span>
                    <span
                      style={{
                        display: 'inline-block',
                        width: 12,
                        height: 12,
                        borderRadius: 2,
                        backgroundColor: val,
                        marginRight: 8,
                        verticalAlign: 'middle',
                      }}
                    />
                    {key}
                  </span>
                ),
              }))}
            />
          </Form.Item>

          <Form.Item name="desc" label="项目描述">
            <Input.TextArea rows={3} placeholder="请输入项目描述" />
          </Form.Item>

          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit" loading={loading}>
                创建项目
              </Button>
              <Button onClick={() => navigate(-1)}>取消</Button>
            </Space>
          </Form.Item>
        </Form>
      </Card>
    </div>
  );
};

export default AddProjectPage;
