/**
 * InterfaceEditForm - Edit form for a single interface
 */
import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Form,
  Input,
  Select,
  Button,
  Tabs,
  Table,
  Space,
  Tag,
  Card,
  message,
} from 'antd';
import { PlusOutlined, DeleteOutlined, ArrowLeftOutlined } from '@ant-design/icons';
import { useInterfaceStore } from '../../../stores/interface';
import { METHOD_COLOR } from '../../../types/constants';
import MonacoEditor from '../../../components/MonacoEditor';

const HTTP_METHODS = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD', 'OPTIONS'];

const InterfaceEditForm: React.FC = () => {
  const { id, actionId } = useParams<{ id: string; actionId: string }>();
  const navigate = useNavigate();
  const { curdata, fetchInterfaceData, editStatus } = useInterfaceStore();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const data = curdata as Record<string, unknown>;

  useEffect(() => {
    if (actionId && actionId !== 'add') {
      fetchInterfaceData(Number(actionId));
    }
  }, [actionId, fetchInterfaceData]);

  useEffect(() => {
    if (data && data._id) {
      form.setFieldsValue({
        title: data.title,
        path: data.path,
        method: data.method,
        status: data.status || 'undone',
        desc: data.desc || '',
        res_body: data.res_body || '',
      });
    }
  }, [data, form]);

  const handleSubmit = async () => {
    setLoading(true);
    try {
      const values = await form.validateFields();
      if (actionId === 'add') {
        await useInterfaceStore.getState().saveImportData({
          ...values,
          project_id: Number(id),
          catid: 0,
        });
      } else {
        // Update
        const { interfaceApi } = await import('../../../services/interface');
        await interfaceApi.update({ id: Number(actionId), ...values });
      }
      message.success('保存成功');
      navigate(`/project/${id}/interface/api`);
    } catch {
      /* handled */
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: 24 }}>
      <div style={{ marginBottom: 16 }}>
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate(-1)}>
          返回
        </Button>
      </div>

      <Card>
        <Form form={form} layout="vertical">
          <Space style={{ width: '100%' }} direction="vertical" size="middle">
            <Form.Item name="title" label="接口名称" rules={[{ required: true }]}>
              <Input placeholder="请输入接口名称" />
            </Form.Item>

            <Space>
              <Form.Item name="method" label="请求方法" rules={[{ required: true }]}>
                <Select style={{ width: 120 }}>
                  {HTTP_METHODS.map((m) => (
                    <Select.Option key={m} value={m}>
                      <Tag color={METHOD_COLOR[m]}>{m}</Tag>
                    </Select.Option>
                  ))}
                </Select>
              </Form.Item>
              <Form.Item name="path" label="接口路径" rules={[{ required: true }]}>
                <Input placeholder="/api/v1/example" style={{ width: 400 }} />
              </Form.Item>
            </Space>

            <Form.Item name="status" label="状态">
              <Select>
                <Select.Option value="undone">未完成</Select.Option>
                <Select.Option value="done">已完成</Select.Option>
              </Select>
            </Form.Item>

            <Form.Item name="desc" label="描述">
              <Input.TextArea rows={2} placeholder="接口描述（支持 Markdown）" />
            </Form.Item>

            <Form.Item name="res_body" label="返回响应 (JSON)">
              <MonacoEditor
                language="json"
                height="200px"
                value={form.getFieldValue('res_body')}
                onChange={(val) => form.setFieldValue('res_body', val)}
              />
            </Form.Item>

            <Form.Item>
              <Button type="primary" onClick={handleSubmit} loading={loading}>
                保存
              </Button>
            </Form.Item>
          </Space>
        </Form>
      </Card>
    </div>
  );
};

export default InterfaceEditForm;
