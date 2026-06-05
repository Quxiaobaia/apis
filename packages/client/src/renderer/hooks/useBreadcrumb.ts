/**
 * Breadcrumb hook - sets breadcrumb in auth store
 */
import { useEffect } from 'react';
import { useAuthStore } from '../stores/auth';

export function useBreadcrumb(items: Array<{ name: string; href?: string }>) {
  const setBreadcrumb = useAuthStore((s) => s.setBreadcrumb);

  useEffect(() => {
    setBreadcrumb(items);
    return () => setBreadcrumb([]);
  }, [items, setBreadcrumb]);
}
