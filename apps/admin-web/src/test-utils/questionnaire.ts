import type { Questionnaire, QuestionnaireListResponse } from '../types/questionnaire.types';
export const buildQuestionnaire = (input: Partial<Questionnaire> = {}): Questionnaire => ({
  id: 1, key: 'entrada', title: 'Entrada publicada', version: 1, isActive: true, useInProject: true,
  publishedAt: '2026-12-01T10:00:00Z', createdAt: '2026-12-01T10:00:00Z', updatedAt: '2026-12-02T10:00:00Z',
  definitionJson: { key: 'entrada', title: 'Entrada publicada', version: 1, sections: [] }, ...input,
});
export const questionnaireList = (items = [buildQuestionnaire()], page = 1, totalItems = items.length): QuestionnaireListResponse => ({
  items, pagination: { page, pageSize: 5, totalItems, totalPages: Math.ceil(totalItems / 5) },
});
