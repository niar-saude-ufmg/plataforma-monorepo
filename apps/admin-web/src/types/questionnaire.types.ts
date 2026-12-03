import type { QuestionnaireDefinition } from '@niar/contracts';
import type { ApiError } from './api.types';

export type Questionnaire = {
  id: number; key: string; title: string; version: number;
  useInProject: boolean; isActive: boolean; publishedAt: string | null;
  definitionJson: QuestionnaireDefinition; createdAt: string; updatedAt: string;
};
export type QuestionnaireListFilters = { key?: string; isActive?: boolean; useInProject?: boolean };
export type QuestionnaireListParams = QuestionnaireListFilters & { page?: number; pageSize?: number };
export type QuestionnaireListPagination = { page: number; pageSize: number; totalItems: number; totalPages: number };
export type QuestionnaireListResponse = { items: Questionnaire[]; pagination: QuestionnaireListPagination };
export type QuestionnaireApiError = ApiError;
