import type { Questionnaire } from '../../types/questionnaire.types';

export const getQuestionnaireStatus = (item: Questionnaire) => item.isActive
  ? { label: 'Ativo', status: 'success' as const }
  : { label: item.publishedAt ? 'Inativo' : 'Salvo', status: 'default' as const };

export const canEditQuestionnaire = (item: Questionnaire) => item.publishedAt === null && !item.isActive;
export const getQuestionnaireProjectUsage = (item: Questionnaire) => item.useInProject
  ? 'Em uso no projeto' : 'Disponível para script e IA';
