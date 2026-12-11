import type { VerificationResult } from '../../components/VerificationResults';
import type { WizardSession } from '../../types/assistant.types';
import { getQuestionnaireReferenceOccurrences, type QuestionnaireDefinition, type QuestionnaireDraftAnswersInput, type QuestionnaireItem, type QuestionnaireItemAnswers, type QuestionnaireSection } from '@niar/contracts';
import { questionnaireItemHeading } from '@niar/shared';

/** Completude calculada pela definição e pelas respostas, sem IA. */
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
  const requiredFields: { label: string; value: unknown }[] = [];
  const answerSections = answers?.sections ?? {};

  const getItemRequirements = (
    section: QuestionnaireSection,
    item: QuestionnaireItem,
    values: QuestionnaireItemAnswers,
    occurrenceDescription?: string,
  ) => {
    const sectionLabel = [section.index, section.title].filter(Boolean).join(' · ');
    if (item.type === 'group') {
      const groupAnswers = values[item.id];
      const answersByField = groupAnswers && typeof groupAnswers === 'object' && !Array.isArray(groupAnswers) ? groupAnswers : {};
      item.fields.forEach((field) => {
        if (!field.required) return;
        const label = [sectionLabel, questionnaireItemHeading(item), field.label, occurrenceDescription]
          .filter(Boolean).join(' · ');
        requiredFields.push({ label, value: answersByField[field.id] });
      });
      return;
    }
    if (!item.required) return;
    const label = [sectionLabel, item.label || questionnaireItemHeading(item), occurrenceDescription]
      .filter(Boolean).join(' · ');
    requiredFields.push({ label, value: values[item.id] });
  };

  definition.sections.forEach((section) => {
    if (section.reference) {
      const occurrences = getQuestionnaireReferenceOccurrences(definition, answerSections, section.id);
      occurrences.forEach((occurrence) => section.questions.forEach((item) =>
        getItemRequirements(section, item, occurrence.answers, occurrence.description)));
      return;
    }
    const saved = answerSections[section.id];
    const values: QuestionnaireItemAnswers = saved && !Array.isArray(saved) ? saved : {};
    section.questions.forEach((item) => getItemRequirements(section, item, values));
  });

  const pending = requiredFields.filter(({ value }) => !hasContent(value)).map(({ label }) => label);
  return { total: requiredFields.length, answered: requiredFields.length - pending.length, pending };
}

/** `passed` é o único sinal do backend: sem ele o critério vira pendência. */
export const toVerificationResults = (items: NonNullable<WizardSession['quality_checklist']['items']>): VerificationResult[] =>
  items.map((entry, index) => ({
    id: entry.id ?? `item-${index}`,
    title: entry.item,
    description: entry.note || undefined,
    status: entry.passed ? 'passed' : 'failed',
  }));
