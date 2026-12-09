import type { ProjectSectionTemplateDefinition } from '@niar/contracts';
import type { ApiError } from './api.types';

export type ProjectTemplate = {
  id: number; templateKey: string; name: string; version: number;
  isActive: boolean; publishedAt: string | null;
  definitionJson: ProjectSectionTemplateDefinition; createdAt: string; updatedAt: string;
};
export type ProjectTemplateListFilters = { templateKey?: string; isActive?: boolean };
export type ProjectTemplateListParams = ProjectTemplateListFilters & { page?: number; pageSize?: number };
export type ProjectTemplateListPagination = { page: number; pageSize: number; totalItems: number; totalPages: number };
export type ProjectTemplateListResponse = { items: ProjectTemplate[]; pagination: ProjectTemplateListPagination };
export type ProjectTemplateApiError = ApiError;
