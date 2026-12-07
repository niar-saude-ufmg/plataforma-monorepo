import { getQuestionnaireReferenceOccurrences, type QuestionnaireAnswerValue, type QuestionnaireDefinition, type QuestionnaireDraftAnswersInput, type QuestionnaireItemAnswers, type QuestionnaireSectionOccurrence, type QuestionnaireTableRow, type QuestionnaireSection as Section } from '@niar/contracts';
import { Alert, Card } from '@niar/ui';
import { QuestionnaireInformation } from './QuestionnaireInformation';
import { QuestionnaireItem, questionnaireItemHeading } from './QuestionnaireItem';
import './QuestionnaireSection.css';

export type QuestionnaireSectionProps = {
  definition: QuestionnaireDefinition; section: Section; answers: QuestionnaireDraftAnswersInput;
  itemId?: string; readOnly?: boolean; onChange?: (answers: QuestionnaireDraftAnswersInput) => void;
};

/** Recalcula referências pela identidade das linhas, nunca pelo texto editável. */
export function reconcileQuestionnaireAnswers(definition: QuestionnaireDefinition, answers: QuestionnaireDraftAnswersInput): QuestionnaireDraftAnswersInput {
  const sections = { ...answers.sections };
  for (const section of definition.sections) {
    if (section.reference) sections[section.id] = getQuestionnaireReferenceOccurrences(definition, sections, section.id);
  }
  return { ...answers, sections };
}

/** Rótulo de cada ocorrência: identificador da linha de origem e descrição. */
export function getQuestionnaireOccurrenceLabels(
  definition: QuestionnaireDefinition,
  sections: QuestionnaireDraftAnswersInput['sections'],
  sectionId: string,
): { id: string; label: string }[] {
  const section = definition.sections.find(({ id }) => id === sectionId);
  const occurrences = section?.reference ? getQuestionnaireReferenceOccurrences(definition, sections, sectionId) : [];
  return occurrences.map((occurrence) => {
    for (const source of definition.sections) {
      const table = source.questions.find((item) => item.type === 'table' && item.id === section?.reference?.table_id);
      if (!table || table.type !== 'table' || !table.reference) continue;
      const sourceAnswers = sections[source.id];
      if (!sourceAnswers || Array.isArray(sourceAnswers)) continue;
      const rows = sourceAnswers[table.id];
      if (!Array.isArray(rows)) continue;
      const row = rows.find((value): value is QuestionnaireTableRow => typeof value === 'object' && value !== null && 'values' in value && value.id === occurrence.id);
      return { id: occurrence.id, label: [row?.values[table.reference.id_column], occurrence.description].filter(Boolean).join(' · ') };
    }
    return { id: occurrence.id, label: occurrence.description };
  });
}

export function QuestionnaireSection({ definition, section, answers, itemId, readOnly = false, onChange }: QuestionnaireSectionProps) {
  const items = itemId ? section.questions.filter((item) => item.id === itemId) : section.questions;
  const saved = answers.sections[section.id];
  const plain: QuestionnaireItemAnswers = saved && !Array.isArray(saved) ? saved : {};
  const occurrences = section.reference ? getQuestionnaireReferenceOccurrences(definition, answers.sections, section.id) : [];
  const labels = getQuestionnaireOccurrenceLabels(definition, answers.sections, section.id);
  const occurrenceTitle = (occurrence: QuestionnaireSectionOccurrence) =>
    labels.find(({ id }) => id === occurrence.id)?.label ?? occurrence.description;
  const change = (id: string, value: QuestionnaireAnswerValue, occurrenceId?: string) => {
    const next = occurrenceId ? occurrences.map((occurrence) => occurrence.id === occurrenceId ? { ...occurrence, answers: { ...occurrence.answers, [id]: value } } : occurrence)
      : { ...plain, [id]: value };
    onChange?.(reconcileQuestionnaireAnswers(definition, { ...answers, sections: { ...answers.sections, [section.id]: next } }));
  };
  return <section className="questionnaire-section" aria-label={section.title}>
    <h2>{[section.index, section.title].filter(Boolean).join(' · ')}</h2>
    {section.description && <p>{section.description}</p>}
    {section.reference && occurrences.length === 0
      ? <Alert severity="info">Nenhum item selecionado na tabela de referência desta seção.</Alert>
      : items.map((item) => section.reference
        ? <div key={item.id} className="questionnaire-occurrences">
            {questionnaireItemHeading(item) && <h3>{questionnaireItemHeading(item)}</h3>}
            <QuestionnaireInformation information={item.information} />
            {occurrences.map((occurrence) => <Card key={occurrence.id} variant="outlined" className="questionnaire-occurrence">
              <p className="questionnaire-occurrence__title">{occurrenceTitle(occurrence)}</p>
              <QuestionnaireItem item={item} showHeading={false} showInformation={false} value={occurrence.answers[item.id]} readOnly={readOnly} onChange={(value) => change(item.id, value, occurrence.id)} />
            </Card>)}
          </div>
        : <QuestionnaireItem key={item.id} item={item} value={plain[item.id]} readOnly={readOnly} onChange={(value) => change(item.id, value)} />)}

  </section>;
}
