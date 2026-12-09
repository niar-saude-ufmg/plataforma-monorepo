import { useId, useState } from 'react';
import { formatQuestionnaireVersion, type ProjectQuestionnaireResponse, type QuestionnaireDraftAnswersInput, type QuestionnaireSection as SectionDefinition, type QuestionnaireItem as ItemDefinition } from '@niar/contracts';
import { getQuestionnaireOccurrenceLabels, QuestionnaireInformation, QuestionnaireSection, questionnaireItemHeading } from '@niar/shared';
import { Alert, Card, PageIntro, Stepper } from '@niar/ui';
import { AssistantStepLayout } from '../../layouts/AssistantStepLayout/AssistantStepLayout';
import { StepNavigation } from '../StepNavigation';
import { isQuestionnaireItemAnswered } from './questionnaire-progress';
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

const itemTitle = (item: { index?: string; title?: string; label?: string }) =>
  questionnaireItemHeading({ index: item.index, title: item.title || item.label });

const sectionTitle = (section: SectionDefinition) => [section.index, section.title].filter(Boolean).join(' · ');

/** A descrição do passo não repete o que o título da seção já diz. */
const stepDescription = ({ section, item }: NavigationItem) => {
  if (!item) return section.description;
  const title = itemTitle(item);
  return title === section.title || title === sectionTitle(section) ? undefined : title;
};

/** Seção por referência abre com a lista das linhas aplicadas na tabela de origem. */
function ReferenceOverview({ definition, section, answers }: {
  definition: ProjectQuestionnaireResponse['definition_json'];
  section: SectionDefinition;
  answers: QuestionnaireDraftAnswersInput;
}) {
  const labels = getQuestionnaireOccurrenceLabels(definition, answers.sections, section.id);
  const source = definition.sections
    .flatMap(({ questions }) => questions)
    .find((item) => item.type === 'table' && item.id === section.reference?.table_id);
  const sourceName = source ? itemTitle(source) : 'tabela de origem';

  return <>
    <h3>Tarefas selecionadas</h3>
    {labels.length === 0
      ? <Alert severity="info">Nenhum item aplicado em {sourceName}. Volte à tabela e marque a coluna Aplicar.</Alert>
      : <>
          <p>
            Esta seção será preenchida para {labels.length === 1 ? 'a tarefa marcada' : `as ${labels.length} tarefas marcadas`} em {sourceName}.
            Cada item terá um bloco de resposta para cada tarefa.
          </p>
          <Card variant="outlined" className="project-questionnaire__reference">
            <ul aria-label="Tarefas selecionadas">
              {labels.map(({ id, label }) => <li key={id}>{label}</li>)}
            </ul>
          </Card>
          <p className="project-questionnaire__reference-hint">
            Para alterar esta lista, volte à tabela de tarefas em {sourceName} e ajuste a coluna Aplicar.
          </p>
        </>}
  </>;
}

export function ProjectQuestionnaire({ questionnaire, answers, initialSectionId, initialItemId, readOnly = false, saving, onChange, onSave, onExit, onBack, onContinue }: ProjectQuestionnaireProps) {
  const panelId = useId();
  const definition = questionnaire.definition_json;
  const items = definition.sections.flatMap<NavigationItem>((section) => {
    if (!section.questions.length) return [{ section, item: undefined }];
    const entries = section.questions.map((item) => ({ section, item }));
    return section.reference ? [{ section, item: undefined }, ...entries] : entries;
  });
  const [index, setIndex] = useState(() => Math.max(0, items.findIndex(({ section, item }) => section.id === initialSectionId && (!initialItemId || item?.id === initialItemId))));
  const [visitedReferenceOverviews, setVisitedReferenceOverviews] = useState<Set<string>>(() => new Set());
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
      if (current?.section.reference && !current.item && position !== index) {
        setVisitedReferenceOverviews((visited) => new Set(visited).add(current.section.id));
      }
      setIndex(position);
    });
  };
  const navigationLabel = current?.item ? `Item atual: ${itemTitle(current.item)}` : `Seção atual: ${current ? sectionTitle(current.section) : ''}`;

  return <div className="project-questionnaire">
    <PageIntro title={questionnaire.title} description={`Modelo ${formatQuestionnaireVersion(questionnaire.version)}`} aria-level={2} />
    <QuestionnaireInformation information={definition.information} />
    {error && <Alert severity="error">{error}</Alert>}
    {current ? <AssistantStepLayout>
      <AssistantStepLayout.Navigation aria-label="Itens do formulário">
        <p className="project-questionnaire__navigation-title">Itens do formulário</p>
        <p className="project-questionnaire__current">{navigationLabel}</p>
        <Stepper variant="clickable" orientation="vertical" aria-label="Itens do formulário" activeStep={index} onStepChange={changeItem}
          steps={items.map((entry) => ({
            label: sectionTitle(entry.section), description: stepDescription(entry), disabled: saving, controls: panelId,
            completed: entry.section.reference && !entry.item
              ? visitedReferenceOverviews.has(entry.section.id) && isQuestionnaireItemAnswered(definition, answers, entry.section, entry.item)
              : isQuestionnaireItemAnswered(definition, answers, entry.section, entry.item),
          }))} />
      </AssistantStepLayout.Navigation>
      <AssistantStepLayout.Content id={panelId}>
        <fieldset className="project-questionnaire__fields" disabled={saving}>
          {current.section.reference && !current.item
            ? <ReferenceOverview definition={definition} section={current.section} answers={answers} />
            : <QuestionnaireSection definition={definition} section={current.section} itemId={current.item?.id} answers={answers} readOnly={readOnly} onChange={onChange} />}
        </fieldset>
      </AssistantStepLayout.Content>
      <AssistantStepLayout.Actions>
        <StepNavigation disabled={saving}
        nextDescription={next
          ? `Próximo item: ${next.item ? itemTitle(next.item) : sectionTitle(next.section)}`
          : 'Ao salvar e continuar, suas respostas serão salvas e você avançará para a escrita das seções do projeto. O projeto ainda não será submetido para avaliação.'}
        nextLabel={next ? 'Próximo item' : readOnly ? 'Continuar' : 'Salvar e continuar'}
        onBack={() => index > 0 ? changeItem(index - 1) : void run(onBack)}
        onSaveAndExit={!readOnly && next ? () => void run(() => onExit(current.section.id, current.item?.id)) : undefined}
        onNext={() => next ? changeItem(index + 1) : void run(onContinue)} />
      </AssistantStepLayout.Actions>
    </AssistantStepLayout> : <Alert severity="info">Este formulário ainda não possui seções.</Alert>}
  </div>;
}
