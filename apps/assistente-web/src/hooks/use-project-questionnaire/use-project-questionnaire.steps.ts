import {
  getQuestionnaireReferenceOccurrences,
  type QuestionnaireDefinition,
  type QuestionnaireDraftAnswersInput,
  type QuestionnaireItem,
  type QuestionnaireSection,
} from '@niar/contracts';
import { questionnaireItemHeading } from '@niar/shared';

export type QuestionnaireNavigationItem = { section: QuestionnaireSection; item?: QuestionnaireItem };
export type QuestionnaireNavigationViewItem = QuestionnaireNavigationItem & {
  label: string;
  description?: string;
  completed: boolean;
  sourceName?: string;
};

export const getQuestionnaireNavigationItems = (definition: QuestionnaireDefinition): QuestionnaireNavigationItem[] =>
  definition.sections.flatMap((section) => {
    if (!section.questions.length) return [{ section, item: undefined }];
    const items = section.questions.map((item) => ({ section, item }));
    return section.reference ? [{ section, item: undefined }, ...items] : items;
  });

export const getQuestionnaireNavigationIndex = (
  items: QuestionnaireNavigationItem[],
  sectionId?: string,
  itemId?: string,
) => Math.max(0, items.findIndex(({ section, item }) =>
  section.id === sectionId && (!itemId || item?.id === itemId),
));

const sectionTitle = (section: QuestionnaireSection) => [section.index, section.title].filter(Boolean).join(' · ');
const itemTitle = (item: { index?: string; title?: string; label?: string }) =>
  questionnaireItemHeading({ index: item.index, title: item.title || item.label });

const stepDescription = ({ section, item }: QuestionnaireNavigationItem) => {
  if (!item) return section.description;
  const title = itemTitle(item);
  return title === section.title || title === sectionTitle(section) ? undefined : title;
};

const hasContent = (value: unknown): boolean => {
  if (typeof value === 'string') return value.trim().length > 0;
  if (Array.isArray(value)) return value.some(hasContent);
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    if ('values' in record) return hasContent(record.values);
    if ('answers' in record) return hasContent(record.answers);
    return Object.values(record).some(hasContent);
  }
  return false;
};

export function isQuestionnaireItemAnswered(
  definition: QuestionnaireDefinition,
  answers: QuestionnaireDraftAnswersInput,
  section: QuestionnaireSection,
  item?: QuestionnaireItem,
): boolean {
  const saved = answers.sections[section.id];
  if (section.reference) {
    const occurrences = getQuestionnaireReferenceOccurrences(definition, answers.sections, section.id);
    if (!occurrences.length) return false;
    return item ? occurrences.every(({ answers: values }) => hasContent(values[item.id])) : true;
  }
  if (!saved || Array.isArray(saved)) return false;
  return item ? hasContent(saved[item.id]) : hasContent(saved);
}

export const getQuestionnaireNavigationView = (
  definition: QuestionnaireDefinition,
  answers: QuestionnaireDraftAnswersInput,
  visitedReferenceOverviews: ReadonlySet<string>,
): QuestionnaireNavigationViewItem[] => getQuestionnaireNavigationItems(definition).map((entry) => {
  const source = entry.section.reference
    ? definition.sections.flatMap(({ questions }) => questions)
      .find((question) => question.type === 'table' && question.id === entry.section.reference?.table_id)
    : undefined;
  const referenceOverview = Boolean(entry.section.reference && !entry.item);
  const overviewWasVisited = visitedReferenceOverviews.has(entry.section.id);
  return {
    ...entry,
    label: sectionTitle(entry.section),
    description: stepDescription(entry),
    completed: (!referenceOverview || overviewWasVisited)
      && isQuestionnaireItemAnswered(definition, answers, entry.section, entry.item),
    sourceName: source ? itemTitle(source) : undefined,
  };
});

