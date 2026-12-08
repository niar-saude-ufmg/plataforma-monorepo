import { requestJson } from '../api/api.service';
import type { CreateQuestionnaireInput, UpdateQuestionnaireInput } from '@niar/contracts';

import type { QuestionnaireResponse, QuestionnairesListResponse } from '@niar/contracts';

import type {
  Questionnaire,
  QuestionnaireListParams,
  QuestionnaireListResponse,
} from '../../types/questionnaire.types';

const toQuestionnaire = (item: QuestionnaireResponse): Questionnaire => ({
  id: item.id,
  key: item.key,
  title: item.title,
  version: item.version,
  useInProject: item.use_in_project,
  isActive: item.is_active,
  publishedAt: item.published_at,
  definitionJson: item.definition_json,
  createdAt: item.created_at,
  updatedAt: item.updated_at,
});

export async function listQuestionnaires(
  params: QuestionnaireListParams = {},
): Promise<QuestionnaireListResponse> {
  const query = new URLSearchParams();
  if (params.key) query.set('key', params.key);
  if (params.isActive !== undefined) query.set('is_active', String(params.isActive));
  if (params.useInProject !== undefined) query.set('use_in_project', String(params.useInProject));
  if (params.page !== undefined) query.set('page', String(params.page));
  if (params.pageSize !== undefined) query.set('page_size', String(params.pageSize));
  const result = await requestJson<QuestionnairesListResponse>(
    `/questionnaires${query.size ? `?${query}` : ''}`,
  );
  return {
    items: result.items.map(toQuestionnaire),
    pagination: {
      page: result.pagination.page,
      pageSize: result.pagination.page_size,
      totalItems: result.pagination.total_items,
      totalPages: result.pagination.total_pages,
    },
  };
}

export async function publishQuestionnaire(id: number): Promise<Questionnaire> {
  return toQuestionnaire(
    await requestJson<QuestionnaireResponse>(`/questionnaires/${id}/publish`, { method: 'POST' }),
  );
}

export async function getQuestionnaire(id: number): Promise<Questionnaire> {
  return toQuestionnaire(await requestJson<QuestionnaireResponse>(`/questionnaires/${id}`));
}

export async function createQuestionnaire(input: CreateQuestionnaireInput): Promise<Questionnaire> {
  return toQuestionnaire(
    await requestJson<QuestionnaireResponse>('/questionnaires', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  );
}

export async function updateQuestionnaire(
  id: number,
  input: UpdateQuestionnaireInput,
): Promise<Questionnaire> {
  return toQuestionnaire(
    await requestJson<QuestionnaireResponse>(`/questionnaires/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    }),
  );
}
