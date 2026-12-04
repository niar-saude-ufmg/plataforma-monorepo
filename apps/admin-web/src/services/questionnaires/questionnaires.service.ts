import type { CreateQuestionnaireInput, UpdateQuestionnaireInput } from '@niar/contracts';
import { ACCESS_TOKEN_STORAGE_KEY } from '@niar/auth';
import type { QuestionnaireResponse, QuestionnairesListResponse } from '@niar/contracts';
import { getAdminApiBaseUrl } from '../auth/auth.service';
import type { Questionnaire, QuestionnaireApiError, QuestionnaireListParams, QuestionnaireListResponse } from '../../types/questionnaire.types';

const toQuestionnaire = (item: QuestionnaireResponse): Questionnaire => ({
  id: item.id, key: item.key, title: item.title, version: item.version,
  useInProject: item.use_in_project, isActive: item.is_active, publishedAt: item.published_at,
  definitionJson: item.definition_json, createdAt: item.created_at, updatedAt: item.updated_at,
});

async function request<T>(path: string, method = 'GET', payload?: unknown): Promise<T> {
  const token = window.localStorage.getItem(ACCESS_TOKEN_STORAGE_KEY);
  const headers = new Headers();
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (payload !== undefined) headers.set('Content-Type', 'application/json');
  let response: Response;
  try { response = await fetch(`${getAdminApiBaseUrl()}${path}`, { method, headers, ...(payload !== undefined ? { body: JSON.stringify(payload) } : {}) }); }
  catch { throw { message: 'Não foi possível conectar ao servidor.' } satisfies QuestionnaireApiError; }
  let body: unknown = null;
  if (response.headers.get('content-type')?.includes('application/json')) {
    try { body = await response.json(); } catch { body = null; }
  }
  if (!response.ok) {
    const message = response.status === 401 ? 'Sua sessão expirou. Entre novamente.'
      : response.status === 403 ? 'Você não tem permissão para gerenciar os artefatos FIAR.'
      : typeof body === 'object' && body !== null && 'error' in body && typeof body.error === 'string'
        ? body.error : 'Não foi possível concluir a operação.';
    throw { status: response.status, message } satisfies QuestionnaireApiError;
  }
  if (!body) throw { message: 'O servidor retornou uma resposta inválida.' } satisfies QuestionnaireApiError;
  return body as T;
}

export async function listQuestionnaires(params: QuestionnaireListParams = {}): Promise<QuestionnaireListResponse> {
  const query = new URLSearchParams();
  if (params.key) query.set('key', params.key);
  if (params.isActive !== undefined) query.set('is_active', String(params.isActive));
  if (params.useInProject !== undefined) query.set('use_in_project', String(params.useInProject));
  if (params.page !== undefined) query.set('page', String(params.page));
  if (params.pageSize !== undefined) query.set('page_size', String(params.pageSize));
  const result = await request<QuestionnairesListResponse>(`/questionnaires${query.size ? `?${query}` : ''}`);
  return { items: result.items.map(toQuestionnaire), pagination: {
    page: result.pagination.page, pageSize: result.pagination.page_size,
    totalItems: result.pagination.total_items, totalPages: result.pagination.total_pages,
  } };
}

export async function publishQuestionnaire(id: number): Promise<Questionnaire> {
  return toQuestionnaire(await request<QuestionnaireResponse>(`/questionnaires/${id}/publish`, 'POST'));
}

export async function getQuestionnaire(id: number): Promise<Questionnaire> {
  return toQuestionnaire(await request<QuestionnaireResponse>(`/questionnaires/${id}`));
}

export async function createQuestionnaire(input: CreateQuestionnaireInput): Promise<Questionnaire> {
  return toQuestionnaire(await request<QuestionnaireResponse>('/questionnaires', 'POST', input));
}

export async function updateQuestionnaire(id: number, input: UpdateQuestionnaireInput): Promise<Questionnaire> {
  return toQuestionnaire(await request<QuestionnaireResponse>(`/questionnaires/${id}`, 'PATCH', input));
}
