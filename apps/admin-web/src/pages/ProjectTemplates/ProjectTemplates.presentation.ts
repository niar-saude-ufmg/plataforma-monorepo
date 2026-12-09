import type { ProjectTemplate } from '../../types/project-template.types';

export const getProjectTemplateStatus = (item: ProjectTemplate) => item.isActive
  ? { label: 'Ativo', status: 'success' as const }
  : { label: item.publishedAt ? 'Inativo' : 'Salvo', status: 'default' as const };

export const canEditProjectTemplate = (item: ProjectTemplate) => item.publishedAt === null && !item.isActive;
