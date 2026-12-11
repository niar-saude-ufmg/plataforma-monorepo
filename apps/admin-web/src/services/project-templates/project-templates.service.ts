import { requestJson } from '../api/api.service';
import type {
  CreateProjectSectionTemplateInput,
  UpdateProjectSectionTemplateInput,
} from '@niar/contracts';

import type {
  ProjectSectionTemplateResponse,
  ProjectSectionTemplatesListResponse,
} from '@niar/contracts';

import type {
  ProjectTemplate,
  ProjectTemplateListParams,
  ProjectTemplateListResponse,
} from '../../types/project-template.types';

const toProjectTemplate = (item: ProjectSectionTemplateResponse): ProjectTemplate => ({
  id: item.id,
  templateKey: item.template_key,
  name: item.name,
  version: item.version,
  isActive: item.is_active,
  publishedAt: item.published_at,
  definitionJson: item.definition_json,
  createdAt: item.created_at,
  updatedAt: item.updated_at,
});

export async function listProjectTemplates(
  params: ProjectTemplateListParams = {},
): Promise<ProjectTemplateListResponse> {
  const query = new URLSearchParams();
  if (params.templateKey) query.set('template_key', params.templateKey);
  if (params.isActive !== undefined) query.set('is_active', String(params.isActive));
  if (params.page !== undefined) query.set('page', String(params.page));
  if (params.pageSize !== undefined) query.set('page_size', String(params.pageSize));
  const result = await requestJson<ProjectSectionTemplatesListResponse>(
    `/project-section-templates${query.size ? `?${query}` : ''}`,
  );
  return {
    items: result.items.map(toProjectTemplate),
    pagination: {
      page: result.pagination.page,
      pageSize: result.pagination.page_size,
      totalItems: result.pagination.total_items,
      totalPages: result.pagination.total_pages,
    },
  };
}

export async function publishProjectTemplate(id: number): Promise<ProjectTemplate> {
  return toProjectTemplate(
    await requestJson<ProjectSectionTemplateResponse>(`/project-section-templates/${id}/publish`, {
      method: 'POST',
    }),
  );
}

export async function getProjectTemplate(id: number): Promise<ProjectTemplate> {
  return toProjectTemplate(
    await requestJson<ProjectSectionTemplateResponse>(`/project-section-templates/${id}`),
  );
}

export async function createProjectTemplate(
  input: CreateProjectSectionTemplateInput,
): Promise<ProjectTemplate> {
  return toProjectTemplate(
    await requestJson<ProjectSectionTemplateResponse>('/project-section-templates', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  );
}

export async function updateProjectTemplate(
  id: number,
  input: UpdateProjectSectionTemplateInput,
): Promise<ProjectTemplate> {
  return toProjectTemplate(
    await requestJson<ProjectSectionTemplateResponse>(`/project-section-templates/${id}`, {
      method: 'PUT',
      body: JSON.stringify(input),
    }),
  );
}
