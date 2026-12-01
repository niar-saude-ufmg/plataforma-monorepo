import { useId, useState } from 'react';
import { formatQuestionnaireVersion, type ProjectQuestionnaireResponse, type QuestionnaireDraftAnswersInput, type QuestionnaireSection as SectionDefinition, type QuestionnaireItem as ItemDefinition } from '@niar/contracts';
import { QuestionnaireInformation, QuestionnaireSection } from '@niar/shared';
import { Alert, PageIntro, Stepper } from '@niar/ui';
import { AssistantStepLayout } from '../../layouts/AssistantStepLayout/AssistantStepLayout';
import { StepNavigation } from '../StepNavigation';
import './ProjectQuestionnaire.scss';

export type ProjectQuestionnaireProps = {
  questionnaire: ProjectQuestionnaireResponse; answers: QuestionnaireDraftAnswersInput;
  initialSectionId?: string; initialItemId?: string; readOnly?: boolean; saving: boolean;
  onChange: (answers: QuestionnaireDraftAnswersInput) => void;
  onSave: (sectionId: string, itemId?: string) => Promise<void>;
  onExit: (sectionId: string, itemId?: string) => Promise<void>;
  onBack: () => Promise<void>; onContinue: () => Promise<void>;
};

type NavigationItem = { section: SectionDefinition; item?: ItemDefinition };

const itemTitle = (item: { index?: string; title?: string; label?: string }) => [item.index?.replace(/\.$/, ''), item.title || item.label].filter(Boolean).join('. ');

export function ProjectQuestionnaire({ questionnaire, answers, initialSectionId, initialItemId, readOnly = false, saving, onChange, onSave, onExit, onBack, onContinue }: ProjectQuestionnaireProps) {
  const panelId = useId();
  const items = questionnaire.definition_json.sections.flatMap<NavigationItem>((section) => section.questions.length
    ? section.questions.map((item) => ({ section, item })) : [{ section, item: undefined }]);
  const [index, setIndex] = useState(() => Math.max(0, items.findIndex(({ section, item }) => section.id === initialSectionId && (!initialItemId || item?.id === initialItemId))));
  const current = items[index];
  const next = items[index + 1];
  const [error, setError] = useState('');
  const run = async (action: () => Promise<void>) => {
    setError('');
    try { await action(); } catch (error) { setError(error instanceof Error ? error.message : 'Não foi possível salvar o formulário.'); }
  };
  const changeItem = (position: number) => {
    const destination = items[position];
    if (!destination || saving) return;
    void run(async () => {
      if (!readOnly) await onSave(destination.section.id, destination.item?.id);
      setIndex(position);
    });
  };
  return <div className="project-questionnaire">
    <PageIntro title={questionnaire.title} description={`Modelo ${formatQuestionnaireVersion(questionnaire.version)}`} aria-level={2} />
    <QuestionnaireInformation information={questionnaire.definition_json.information} />
    {error && <Alert severity="error">{error}</Alert>}
    {current ? <AssistantStepLayout>
      <AssistantStepLayout.Navigation aria-label="Itens do formulário">
        <p className="project-questionnaire__navigation-title">Itens do formulário</p>
        <p className="project-questionnaire__current">Item atual: {current.item ? itemTitle(current.item) : current.section.title}</p>
        <Stepper variant="clickable" orientation="vertical" aria-label="Itens do formulário" activeStep={index} onStepChange={changeItem}
          steps={items.map(({ section, item }) => ({ label: [section.index, section.title].filter(Boolean).join(' · '), description: item ? itemTitle(item) : section.description, disabled: saving, controls: panelId }))} />
      </AssistantStepLayout.Navigation>
      <AssistantStepLayout.Content id={panelId}>
        <fieldset className="project-questionnaire__fields" disabled={saving}>
          <QuestionnaireSection definition={questionnaire.definition_json} section={current.section} itemId={current.item?.id} answers={answers} readOnly={readOnly} onChange={onChange} />
        </fieldset>
      </AssistantStepLayout.Content>
      <AssistantStepLayout.Actions>
        <StepNavigation disabled={saving}
        nextDescription={next ? `Próximo item: ${next.item ? itemTitle(next.item) : next.section.title}` : undefined}
        nextLabel={next ? 'Próximo item' : readOnly ? 'Continuar' : 'Salvar e continuar'}
        onBack={() => index > 0 ? changeItem(index - 1) : void run(onBack)}
        onSaveAndExit={!readOnly && next ? () => void run(() => onExit(current.section.id, current.item?.id)) : undefined}
        onNext={() => next ? changeItem(index + 1) : void run(onContinue)} />
      </AssistantStepLayout.Actions>
    </AssistantStepLayout> : <Alert severity="info">Este formulário ainda não possui seções.</Alert>}
  </div>;
}
