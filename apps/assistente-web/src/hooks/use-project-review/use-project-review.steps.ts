import type { VerificationResult } from '../../components/VerificationResults';
import type { WizardSession } from '../../types/assistant.types';
import type { QuestionnaireDefinition, QuestionnaireDraftAnswersInput } from '@niar/contracts';

/** Completude calculada só pela definição e pelas respostas locais, sem IA. */
export type QuestionnaireProgress = {
  total: number;
  answered: number;
  pending: string[];
};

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

export function getQuestionnaireProgress(
  definition: QuestionnaireDefinition,
  answers: QuestionnaireDraftAnswersInput | null,
): QuestionnaireProgress {
  const sections = definition.sections ?? [];
  const pending = sections
    .filter((section) => !hasContent(answers?.sections?.[section.id]))
    .map((section) => section.title);

  return { total: sections.length, answered: sections.length - pending.length, pending };
}

/** `passed` é o único sinal do backend: sem ele o critério vira pendência. */
export const toVerificationResults = (items: NonNullable<WizardSession['quality_checklist']['items']>): VerificationResult[] =>
  items.map((entry, index) => ({
    id: entry.id ?? `item-${index}`,
    title: entry.item,
    description: entry.note || undefined,
    status: entry.passed ? 'passed' : 'failed',
  }));
