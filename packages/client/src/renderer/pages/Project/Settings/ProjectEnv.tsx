/**
 * ProjectEnv - Environment variable configuration
 */
import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Card, Table, Input, Button, Space, message } from 'antd';
import { PlusOutlined, DeleteOutlined } from '@ant-design/icons';
import { useProjectStore } from '../../../stores/project';

interface EnvItem {
  name: string;
  domain: string;
  header: Array<{ name: string; value: string }>;
  global: Array<{ name: string; value: string }>;
}

const ProjectEnv: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { projectEnv, getEnv, updateEnv } = useProjectStore();
  const [envList, setEnvList] = useState<EnvItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (id) {
      getEnv(Number(id));
    }
  }, [id, getEnv]);

  useEffect(() => {
    setEnvList(projectEnv);
  }, [projectEnv]);

  const handleSave = async () => {
    if (!id) return;
    setLoading(true);
    try {
      await updateEnv({ id: Number(id), env: envList });
      message.success('保存成功');
    } catch {
      /* handled */
    } finally {
      setLoading(false);
    }
  };

  const handleAddEnv = () => {
    setEnvList((prev) => [
      ...prev,
      { name: '', domain: '', header: [], global: [] },
    ]);
  };

  const handleRemoveEnv = (index: number) => {
    setEnvList((prev) => prev.filter((_, i) => i !== index));
  };

  const handleUpdateEnv = (
    index: number,
    field: 'name' | 'domain',
    value: string,
  ) => {
    setEnvList((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: value };
      return next;
    });
  };

  return (
    <Card size="small">
      <div style={{ marginBottom: 16 }}>
        <Button icon={<PlusOutlined />} onClick={handleAddEnv}>
          添加环境
        </Button>
      </div>
      {envList.map((env, index) => (
        <Card
          key={index}
          size="small"
          title={`环境 ${index + 1}`}
          style={{ marginBottom: 12 }}
          extra={
            <Button
              size="small"
              danger
              icon={<DeleteOutlined />}
              onClick={() => handleRemoveEnv(index)}
            />
          }
        >
          <Space direction="vertical" style={{ width: '100%' }}>
            <Input
              addonBefore="环境名称"
              value={env.name}
              onChange={(e) => handleUpdateEnv(index, 'name', e.target.value)}
              placeholder="如：开发环境"
            />
            <Input
              addonBefore="域名"
              value={env.domain}
              onChange={(e) => handleUpdateEnv(index, 'domain', e.target.value)}
              placeholder="如：http://api.dev.example.com"
            />
          </Space>
        </Card>
      ))}
      <Button type="primary" onClick={handleSave} loading={loading}>
        保存环境配置
      </Button>
    </Card>
  );
};

export default ProjectEnv;
