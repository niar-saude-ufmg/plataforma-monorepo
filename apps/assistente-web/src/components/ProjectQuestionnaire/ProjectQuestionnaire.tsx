import { useId } from 'react';
import { type ProjectQuestionnaireResponse, type QuestionnaireDraftAnswersInput, type QuestionnaireItem, type QuestionnaireSection as SectionDefinition } from '@niar/contracts';
import { getQuestionnaireOccurrenceLabels, QuestionnaireInformation, QuestionnaireSection } from '@niar/shared';
import { Alert, Card, PageIntro, Stepper } from '@niar/ui';
import { AssistantStepLayout } from '../../layouts/AssistantStepLayout/AssistantStepLayout';
import { StepNavigation } from '../StepNavigation';
import './ProjectQuestionnaire.scss';

type QuestionnaireNavigationViewItem = {
  section: SectionDefinition;
  item?: QuestionnaireItem;
  label: string;
  description?: string;
  completed: boolean;
  sourceName?: string;
};

export type ProjectQuestionnaireTexts = {
  version: (version: number) => string;
  navigationTitle: string;
  selectedTasks: string;
  empty: string;
  noTasks: (source: string) => string;
  taskDescription: (count: number, source: string) => string;
  taskHint: (source: string) => string;
};

export type ProjectQuestionnaireProps = {
  texts: ProjectQuestionnaireTexts;
  questionnaire: ProjectQuestionnaireResponse;
  answers: QuestionnaireDraftAnswersInput;
  navigationItems: QuestionnaireNavigationViewItem[];
  activeIndex: number;
  currentLabel: string;
  nextLabel: string;
  nextDescription: string;
  readOnly?: boolean;
  saving: boolean;
  onChange: (answers: QuestionnaireDraftAnswersInput) => void;
  onStepChange: (index: number) => void;
  onBack: () => void;
  onNext: () => void;
  onExit: () => void;
};

/** Seção por referência abre com a lista das linhas aplicadas na tabela de origem. */
function ReferenceOverview({ definition, section, answers, sourceName, texts }: {
  definition: ProjectQuestionnaireResponse['definition_json'];
  section: SectionDefinition;
  answers: QuestionnaireDraftAnswersInput;
  sourceName: string;
  texts: ProjectQuestionnaireTexts;
}) {
  const labels = getQuestionnaireOccurrenceLabels(definition, answers.sections, section.id);

  return <>
    <h3>{texts.selectedTasks}</h3>
    {labels.length === 0
      ? <Alert severity="info">{texts.noTasks(sourceName)}</Alert>
      : <>
          <p>
            {texts.taskDescription(labels.length, sourceName)}
          </p>
          <Card variant="outlined" className="project-questionnaire__reference">
            <ul aria-label={texts.selectedTasks}>
              {labels.map(({ id, label }) => <li key={id}>{label}</li>)}
            </ul>
          </Card>
          <p className="project-questionnaire__reference-hint">
            {texts.taskHint(sourceName)}
          </p>
        </>}
  </>;
}

export function ProjectQuestionnaire({
  texts,
  questionnaire,
  answers,
  navigationItems,
  activeIndex,
  currentLabel,
  nextLabel,
  nextDescription,
  readOnly = false,
  saving,
  onChange,
  onStepChange,
  onBack,
  onNext,
  onExit,
}: ProjectQuestionnaireProps) {
  const panelId = useId();
  const definition = questionnaire.definition_json;
  const current = navigationItems[activeIndex];

  return <div className="project-questionnaire">
    <PageIntro title={questionnaire.title} description={texts.version(questionnaire.version)} aria-level={2} />
    <QuestionnaireInformation information={definition.information} />
    {current ? <AssistantStepLayout>
      <AssistantStepLayout.Navigation aria-label={texts.navigationTitle}>
        <p className="project-questionnaire__navigation-title">{texts.navigationTitle}</p>
        <p className="project-questionnaire__current">{currentLabel}</p>
        <Stepper variant="clickable" orientation="vertical" aria-label={texts.navigationTitle} activeStep={activeIndex} onStepChange={onStepChange}
          steps={navigationItems.map((entry) => ({
            label: entry.label,
            description: entry.description,
            disabled: saving,
            controls: panelId,
            completed: entry.completed,
          }))} />
      </AssistantStepLayout.Navigation>
      <AssistantStepLayout.Content id={panelId}>
        <fieldset className="project-questionnaire__fields" disabled={saving}>
          {current.section.reference && !current.item
            ? <ReferenceOverview definition={definition} section={current.section} answers={answers} sourceName={current.sourceName ?? ''} texts={texts} />
            : <QuestionnaireSection definition={definition} section={current.section} itemId={current.item?.id} answers={answers} readOnly={readOnly} onChange={onChange} />}
        </fieldset>
      </AssistantStepLayout.Content>
      <AssistantStepLayout.Actions>
        <StepNavigation disabled={saving}
          nextDescription={nextDescription}
          nextLabel={nextLabel}
          onBack={onBack}
          onSaveAndExit={!readOnly ? onExit : undefined}
          onNext={onNext} />
      </AssistantStepLayout.Actions>
    </AssistantStepLayout> : <Alert severity="info">{texts.empty}</Alert>}
  </div>;
}
