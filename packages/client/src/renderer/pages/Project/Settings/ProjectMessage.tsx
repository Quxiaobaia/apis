/**
 * ProjectMessage - Basic project config form
 */
import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Form, Input, Button, Select, Switch, message, Card, Space } from 'antd';
import { useProjectStore } from '../../../stores/project';
import { PROJECT_COLOR } from '../../../types/constants';

const ProjectMessage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { currProject, updateProject } = useProjectStore();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (currProject) {
      form.setFieldsValue({
        name: currProject.name,
        basepath: currProject.basepath,
        desc: currProject.desc,
        project_type: currProject.project_type,
        color: currProject.color,
        switch_notice: currProject.switch_notice,
      });
    }
  }, [currProject, form]);

  const handleSubmit = async (values: Record<string, unknown>) => {
    if (!id) return;
    setLoading(true);
    try {
      await updateProject({ id: Number(id), ...values } as {
        id: number;
        name?: string;
        basepath?: string;
        desc?: string;
        color?: string;
        switch_notice?: boolean;
      });
      message.success('保存成功');
    } catch {
      /* handled */
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card size="small">
      <Form form={form} layout="vertical" onFinish={handleSubmit} style={{ maxWidth: 500 }}>
        <Form.Item name="name" label="项目名称" rules={[{ required: true }]}>
          <Input />
        </Form.Item>
        <Form.Item name="basepath" label="基本路径" rules={[{ required: true }]}>
          <Input />
        </Form.Item>
        <Form.Item name="desc" label="描述">
          <Input.TextArea rows={3} />
        </Form.Item>
        <Form.Item name="color" label="颜色">
          <Select>
            {Object.entries(PROJECT_COLOR).map(([key, val]) => (
              <Select.Option key={key} value={key}>
                <Space>
                  <span style={{ display: 'inline-block', width: 12, height: 12, borderRadius: 2, background: val }} />
                  {key}
                </Space>
              </Select.Option>
            ))}
          </Select>
        </Form.Item>
        <Form.Item name="switch_notice" label="消息通知" valuePropName="checked">
          <Switch />
        </Form.Item>
        <Form.Item>
          <Button type="primary" htmlType="submit" loading={loading}>
            保存
          </Button>
        </Form.Item>
      </Form>
    </Card>
  );
};

export default ProjectMessage;
