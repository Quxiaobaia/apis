/**
 * Project hook - loads project data when ID param changes
 */
import { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useProjectStore } from '../stores/project';
import { useAuthStore } from '../stores/auth';

export function useProject() {
  const { id } = useParams<{ id: string }>();
  const getProject = useProjectStore((s) => s.getProject);
  const currProject = useProjectStore((s) => s.currProject);
  const setBreadcrumb = useAuthStore((s) => s.setBreadcrumb);

  useEffect(() => {
    if (id) {
      getProject(Number(id));
    }
  }, [id, getProject]);

  useEffect(() => {
    if (currProject) {
      setBreadcrumb([{ name: currProject.name }]);
    }
  }, [currProject, setBreadcrumb]);

  return currProject;
}
