/**
 * ProjectToken - Token management
 */
import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Card, Typography, Button, Input, message, Divider } from 'antd';
import { KeyOutlined, ReloadOutlined, CopyOutlined } from '@ant-design/icons';
import { useProjectStore } from '../../../stores/project';

const ProjectToken: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { token, getToken, updateToken } = useProjectStore();

  useEffect(() => {
    if (id) {
      getToken(Number(id));
    }
  }, [id, getToken]);

  const handleRegenerate = async () => {
    if (!id) return;
    try {
      await updateToken(Number(id));
      getToken(Number(id));
      message.success('Token 已重新生成');
    } catch {
      /* handled */
    }
  };

  const handleCopy = () => {
    if (token) {
      navigator.clipboard.writeText(token);
      message.success('Token 已复制到剪贴板');
    }
  };

  return (
    <Card size="small">
      <Typography.Title level={5}>
        <KeyOutlined /> 项目 Token
      </Typography.Title>
      <Typography.Paragraph type="secondary">
        Token 用于第三方系统访问项目接口数据，请妥善保管。
      </Typography.Paragraph>

      <Divider />

      <Input
        value={token || ''}
        readOnly
        addonAfter={
          <Button type="text" size="small" icon={<CopyOutlined />} onClick={handleCopy} />
        }
        style={{ maxWidth: 400 }}
      />

      <div style={{ marginTop: 16 }}>
        <Button icon={<ReloadOutlined />} onClick={handleRegenerate}>
          重新生成
        </Button>
      </div>
    </Card>
  );
};

export default ProjectToken;
