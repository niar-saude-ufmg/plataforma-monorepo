import type { CreateProjectSectionTemplateInput, UpdateProjectSectionTemplateInput } from '@niar/contracts';
import { ACCESS_TOKEN_STORAGE_KEY } from '@niar/auth';
import type { ProjectSectionTemplateResponse, ProjectSectionTemplatesListResponse } from '@niar/contracts';
import { getAdminApiBaseUrl } from '../auth/auth.service';
import type { ProjectTemplate, ProjectTemplateApiError, ProjectTemplateListParams, ProjectTemplateListResponse } from '../../types/project-template.types';

const toProjectTemplate = (item: ProjectSectionTemplateResponse): ProjectTemplate => ({
  id: item.id, templateKey: item.template_key, name: item.name, version: item.version,
  isActive: item.is_active, publishedAt: item.published_at,
  definitionJson: item.definition_json, createdAt: item.created_at, updatedAt: item.updated_at,
});

async function request<T>(path: string, method = 'GET', payload?: unknown): Promise<T> {
  const token = window.localStorage.getItem(ACCESS_TOKEN_STORAGE_KEY);
  const headers = new Headers();
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (payload !== undefined) headers.set('Content-Type', 'application/json');
  let response: Response;
  try { response = await fetch(`${getAdminApiBaseUrl()}${path}`, { method, headers, ...(payload !== undefined ? { body: JSON.stringify(payload) } : {}) }); }
  catch { throw { message: 'Não foi possível conectar ao servidor.' } satisfies ProjectTemplateApiError; }
  let body: unknown = null;
  if (response.headers.get('content-type')?.includes('application/json')) {
    try { body = await response.json(); } catch { body = null; }
  }
  if (!response.ok) {
    const message = response.status === 401 ? 'Sua sessão expirou. Entre novamente.'
      : response.status === 403 ? 'Você não tem permissão para gerenciar os templates de projeto.'
      : typeof body === 'object' && body !== null && 'error' in body && typeof body.error === 'string'
        ? body.error : 'Não foi possível concluir a operação.';
    throw { status: response.status, message } satisfies ProjectTemplateApiError;
  }
  if (!body) throw { message: 'O servidor retornou uma resposta inválida.' } satisfies ProjectTemplateApiError;
  return body as T;
}

export async function listProjectTemplates(params: ProjectTemplateListParams = {}): Promise<ProjectTemplateListResponse> {
  const query = new URLSearchParams();
  if (params.templateKey) query.set('template_key', params.templateKey);
  if (params.isActive !== undefined) query.set('is_active', String(params.isActive));
  if (params.page !== undefined) query.set('page', String(params.page));
  if (params.pageSize !== undefined) query.set('page_size', String(params.pageSize));
  const result = await request<ProjectSectionTemplatesListResponse>(`/project-section-templates${query.size ? `?${query}` : ''}`);
  return { items: result.items.map(toProjectTemplate), pagination: {
    page: result.pagination.page, pageSize: result.pagination.page_size,
    totalItems: result.pagination.total_items, totalPages: result.pagination.total_pages,
  } };
}

export async function publishProjectTemplate(id: number): Promise<ProjectTemplate> {
  return toProjectTemplate(await request<ProjectSectionTemplateResponse>(`/project-section-templates/${id}/publish`, 'POST'));
}

export async function getProjectTemplate(id: number): Promise<ProjectTemplate> {
  return toProjectTemplate(await request<ProjectSectionTemplateResponse>(`/project-section-templates/${id}`));
}

export async function createProjectTemplate(input: CreateProjectSectionTemplateInput): Promise<ProjectTemplate> {
  return toProjectTemplate(await request<ProjectSectionTemplateResponse>('/project-section-templates', 'POST', input));
}

export async function updateProjectTemplate(id: number, input: UpdateProjectSectionTemplateInput): Promise<ProjectTemplate> {
  return toProjectTemplate(await request<ProjectSectionTemplateResponse>(`/project-section-templates/${id}`, 'PUT', input));
}
