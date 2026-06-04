/**
 * Project page - redirects to API manager
 */
import React, { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';

const ProjectPage: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();

  useEffect(() => {
    if (projectId) {
      navigate(`/projects/${projectId}/apis`, { replace: true });
    }
  }, [projectId, navigate]);

  return null;
};

export default ProjectPage;
