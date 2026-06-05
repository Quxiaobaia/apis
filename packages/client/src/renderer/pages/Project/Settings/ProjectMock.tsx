/**
 * ProjectMock - Global mock script configuration
 */
import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Card, Button, message } from 'antd';
import { useProjectStore } from '../../../stores/project';
import MonacoEditor from '../../../components/MonacoEditor';

const ProjectMock: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { currProject, updateProject, getProject } = useProjectStore();
  const [mockScript, setMockScript] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (id) {
      getProject(Number(id));
    }
  }, [id, getProject]);

  useEffect(() => {
    if (currProject) {
      setMockScript(currProject.project_mock_script || '');
    }
  }, [currProject]);

  const handleSave = async () => {
    if (!id) return;
    setLoading(true);
    try {
      await updateProject({
        id: Number(id),
        project_mock_script: mockScript,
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
      <MonacoEditor
        language="javascript"
        value={mockScript}
        onChange={(val) => setMockScript(val || '')}
        height="400px"
      />
      <div style={{ marginTop: 12 }}>
        <Button type="primary" onClick={handleSave} loading={loading}>
          保存
        </Button>
      </div>
    </Card>
  );
};

export default ProjectMock;
