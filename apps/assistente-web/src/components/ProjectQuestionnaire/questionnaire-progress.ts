import {
  getQuestionnaireReferenceOccurrences,
  type QuestionnaireDefinition,
  type QuestionnaireDraftAnswersInput,
  type QuestionnaireItem,
  type QuestionnaireSection,
} from '@niar/contracts';

const hasContent = (value: unknown): boolean => {
  if (typeof value === 'string') return value.trim().length > 0;
  if (Array.isArray(value)) return value.some(hasContent);
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    // Linha de tabela e ocorrência carregam chaves técnicas; só o conteúdo conta.
    if ('values' in record) return hasContent(record.values);
    if ('answers' in record) return hasContent(record.answers);
    return Object.values(record).some(hasContent);
  }
  return false;
};

/**
 * Marca o passo como preenchido só pelas respostas locais, sem inferir conteúdo.
 * Em seção por referência, o item exige resposta em todas as tarefas aplicadas.
 */
export function isQuestionnaireItemAnswered(
  definition: QuestionnaireDefinition,
  answers: QuestionnaireDraftAnswersInput,
  section: QuestionnaireSection,
  item?: QuestionnaireItem,
): boolean {
  const saved = answers.sections[section.id];

  if (section.reference) {
    const occurrences = getQuestionnaireReferenceOccurrences(definition, answers.sections, section.id);
    if (occurrences.length === 0) return false;
    if (!item) return true;
    return occurrences.every((occurrence) => hasContent(occurrence.answers[item.id]));
  }

  if (!saved || Array.isArray(saved)) return false;
  if (!item) return hasContent(saved);
  return hasContent(saved[item.id]);
}
