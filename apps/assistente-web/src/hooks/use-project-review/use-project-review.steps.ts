import type { VerificationResult } from '../../components/VerificationResults';
import type { WizardSession } from '../../types/assistant.types';
import type { ProjectSectionPreview } from '../../components/ProjectWriting/ProjectWriting.types';
import { getQuestionnaireReferenceOccurrences, type QuestionnaireDefinition, type QuestionnaireDraftAnswersInput, type QuestionnaireItem, type QuestionnaireItemAnswers, type QuestionnaireSection } from '@niar/contracts';
import { questionnaireItemHeading } from '@niar/shared';

/** Completude calculada pela definição e pelas respostas, sem IA. */
export type QuestionnaireProgress = {
  total: number;
  answered: number;
  requiredTotal: number;
  pending: { label: string; required: boolean }[];
};

export type ProjectProgress = QuestionnaireProgress;

/** Completude das seções obrigatórias vem do modelo ativo, não de nomes fixos. */
export function getProjectProgress(
  sections: readonly Pick<ProjectSectionPreview, 'key' | 'label' | 'required'>[],
  values: Record<string, string>,
  titleField: { label: string; value: string; required: boolean },
): ProjectProgress {
  const fields = [
    { label: titleField.label, required: titleField.required, value: titleField.value },
    ...sections.map(({ key, label, required }) => ({ label, required, value: values[key] ?? '' })),
  ];
  const pending = fields
    .filter(({ value }) => !value.trim())
    .map(({ label, required }) => ({ label, required }));
  const requiredTotal = fields.filter(({ required }) => required).length;
  return {
    total: fields.length,
    answered: fields.length - pending.length,
    requiredTotal,
    pending,
  };
}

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
  const fields: { label: string; value: unknown; required: boolean }[] = [];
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
        const label = [sectionLabel, questionnaireItemHeading(item), field.label, occurrenceDescription]
          .filter(Boolean).join(' · ');
        fields.push({ label, value: answersByField[field.id], required: field.required ?? false });
      });
      return;
    }
    const label = [sectionLabel, item.label || questionnaireItemHeading(item), occurrenceDescription]
      .filter(Boolean).join(' · ');
    fields.push({ label, value: values[item.id], required: item.required ?? false });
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

  const pending = fields
    .filter(({ value }) => !hasContent(value))
    .map(({ label, required }) => ({ label, required }));
  const requiredTotal = fields.filter(({ required }) => required).length;
  return { total: fields.length, answered: fields.length - pending.length, requiredTotal, pending };
}

/** `passed` é o único sinal do backend: sem ele o critério vira pendência. */
export const toVerificationResults = (items: NonNullable<WizardSession['quality_checklist']['items']>): VerificationResult[] =>
  items.map((entry, index) => ({
    id: entry.id ?? `item-${index}`,
    title: entry.item,
    description: entry.note || undefined,
    status: entry.passed ? 'passed' : 'failed',
  }));
