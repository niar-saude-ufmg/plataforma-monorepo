import './Project.scss';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { reconcileQuestionnaireAnswers } from '@niar/shared';
import type { ProjectQuestionnaireResponse, QuestionnaireDraftAnswersInput } from '@niar/contracts';
import { Alert, Button, Card, PageIntro, Stepper } from '@niar/ui';
import { ProjectStart, type ProjectStartSource } from '../../components/ProjectStart';
import { ProjectWriting } from '../../components/ProjectWriting';
import { ProjectReview } from '../../components/ProjectReview';
import { DataEngineering } from '../../components/DataEngineering';
import { StepNavigation } from '../../components/StepNavigation';
import { ProjectQuestionnaire } from '../../components/ProjectQuestionnaire';
import { newAssistantRoute } from '../../routes/assistant-routes';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { getActiveProjectQuestionnaire, getProject, getProjectQuestionnaire } from '../../store/projects/projects.api';
import { selectActiveProjectQuestionnaire, selectProjectQuestionnaireOperation } from '../../store/projects/projects.selectors';
import type { WizardSession } from '../../types/assistant.types';
import { toApiError } from '../../services/http';

const PROJECT_STEPS = [
  { key: 'start', label: 'Início' }, { key: 'questionnaire', label: 'Formulário FIAR' },
  { key: 'project', label: 'Projeto de pesquisa' }, { key: 'review', label: 'Revisão' },
  { key: 'data_engineering', label: 'Engenharia de dados' },
] as const;
type ProjectStep = (typeof PROJECT_STEPS)[number]['key'];
const isStep = (value: unknown): value is ProjectStep => PROJECT_STEPS.some(({ key }) => key === value);

export function Project() {
  const navigate = useNavigate();
  const { id } = useParams();
  const dispatch = useAppDispatch();
  const preview = useAppSelector(selectActiveProjectQuestionnaire);
  const operation = useAppSelector(selectProjectQuestionnaireOperation);
  const [session, setSession] = useState<WizardSession | null>(null);
  const [boundForm, setBoundForm] = useState<ProjectQuestionnaireResponse | null>(null);
  const [answers, setAnswers] = useState<QuestionnaireDraftAnswersInput | null>(null);
  const [title, setTitle] = useState('');
  // Conteúdo da etapa de início; o File fica só aqui, nunca no Redux.
  const [startSource, setStartSource] = useState<ProjectStartSource>('blank');
  const [startText, setStartText] = useState('');
  const [startFile, setStartFile] = useState<File | null>(null);
  const [activeKey, setActiveKey] = useState<ProjectStep>('start');
  const [loadingSession, setLoadingSession] = useState(Boolean(id));
  const saving = false;
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let cancelled = false;
    if (!id) {
      setSession(null); setBoundForm(null); setAnswers(null); setActiveKey('start'); setTitle(''); setError(''); setLoadingSession(false);
      setStartSource('blank'); setStartText(''); setStartFile(null);
      void dispatch(getActiveProjectQuestionnaire());
      return;
    }
    setLoadingSession(true); setSession(null); setBoundForm(null); setError('');
    const load = async () => {
      try {
        if (!/^[1-9]\d*$/.test(id)) throw new Error('Projeto inválido.');
        const project = await dispatch(getProject(Number(id))).unwrap();
        const form = await dispatch(getProjectQuestionnaire(project.id)).unwrap();
        if (cancelled) return;
        setSession(project); setTitle(project.title); setBoundForm(form);
        setAnswers(form ? project.section_data._questionnaire ?? { questionnaire_id: form.id, sections: {} } : null);
        setActiveKey(isStep(project.section_data._assistant_step) ? project.section_data._assistant_step : 'start');
      } catch (cause) { if (!cancelled) setError(toApiError(cause, 'Falha ao carregar o projeto.').message); }
      finally { if (!cancelled) setLoadingSession(false); }
    };
    void load();
    return () => { cancelled = true; };
  }, [dispatch, id, retry]);

  const loading = Boolean(id) && loadingSession;
  const includeForm = session ? boundForm !== null : preview?.is_active === true && preview.use_in_project === true && Boolean(preview.published_at);
  const steps = PROJECT_STEPS.filter(({ key }) => key !== 'questionnaire' || includeForm);
  const activeStep = Math.max(0, steps.findIndex(({ key }) => key === activeKey));
  const currentStep = steps[activeStep];
  const readOnly = false;
  const formError = !id && operation.status === 'failed' ? operation.error?.message : undefined;
  // Só o texto das seções alimenta a lista de verificação; chaves internas começam com _.
  const hasProjectContent = Boolean(startText.trim()) || Object.entries(session?.section_data ?? {})
    .some(([key, value]) => !key.startsWith('_') && typeof value === 'string' && value.trim().length > 0);

  const updateLocalDraft = async (next: ProjectStep, sectionId?: string, itemId?: string) => {
    const draft = boundForm && answers ? reconcileQuestionnaireAnswers(boundForm.definition_json, answers) : null;
    if (draft) setAnswers(draft);
    setSession((current) => current ? { ...current, title, section_data: {
      ...current.section_data,
      _assistant_step: next,
      ...(sectionId ? { _questionnaire_current_section: sectionId, _questionnaire_current_item: itemId ?? null } : {}),
      ...(draft ? { _questionnaire: draft } : {}),
    } } : null);
  };

  const goTo = async (next: ProjectStep) => {
    if (loading) return;
    setError('');
    if (!session) {
      if (includeForm && preview && !boundForm) {
        setBoundForm(preview);
        setAnswers({ questionnaire_id: preview.id, sections: {} });
      }
      setActiveKey(next);
      return;
    }
    try { await updateLocalDraft(next); setActiveKey(next); } catch (cause) { setError(cause instanceof Error ? cause.message : 'Não foi possível salvar.'); }
  };

  // A etapa de início traz a própria navegação dentro do cartão, como no Figma.
  const navigation = currentStep.key === 'questionnaire' || currentStep.key === 'start' ? null
    : <StepNavigation disabled={saving} nextDisabled={loading || activeStep === steps.length - 1}
        nextLabel={currentStep.key === 'review' ? 'Continuar' : undefined}
        nextDescription={currentStep.key === 'review' && steps[activeStep + 1] ? `Próxima etapa: ${steps[activeStep + 1].label}` : undefined}
        onBack={() => activeStep === 0 ? navigate(newAssistantRoute('/projetos')) : void goTo(steps[activeStep - 1].key)}
        onExit={currentStep.key === 'review' ? () => navigate(newAssistantRoute('/projetos')) : undefined}
        onSaveAndExit={currentStep.key !== 'review' && session && !readOnly ? () => { void (async () => { try { await updateLocalDraft(currentStep.key); navigate(newAssistantRoute('/projetos')); } catch (cause) { setError(cause instanceof Error ? cause.message : 'Não foi possível salvar.'); } })(); } : undefined}
        onNext={() => { void goTo(steps[Math.min(activeStep + 1, steps.length - 1)].key); }} />;

  const header = <>
    <PageIntro title={currentStep.key === 'questionnaire' ? 'Formulário FIAR' : session ? title || 'Projeto' : 'Novo projeto'} description={currentStep.key === 'questionnaire' ? 'Apresente o projeto e as tarefas de IA que serão avaliadas pelo NIAR-Saúde.' : 'Estruture seu projeto de pesquisa com o apoio do assistente.'} />
    <div className="assistant-next-project-stepper">
      <Stepper variant="clickable" aria-label="Etapas do projeto" activeStep={activeStep}
        steps={steps.map(({ label }) => ({ label, controls: 'assistant-next-project-step', disabled: loading }))}
        onStepChange={(index) => { void goTo(steps[index].key); }} />
    </div>
    {!loading && <Alert severity="info" role="status">Prévia em desenvolvimento: navegação liberada, sem salvar rascunho.</Alert>}
    {(error || formError) && <Alert severity="error" action={formError || (id && !session) ? <Button size="small" onClick={() => setRetry((value) => value + 1)}>Tentar novamente</Button> : undefined}>{error || formError}</Alert>}
  </>;

  const content = <>
      <div id="assistant-next-project-step" aria-busy={loading || saving}>
        {loading ? <p role="status">Carregando o projeto e seu formulário...</p>
          : currentStep.key === 'questionnaire' && boundForm && answers
            ? <ProjectQuestionnaire key={`${session?.id}-${boundForm.id}`} questionnaire={boundForm} answers={answers} saving={saving} readOnly={readOnly}
                initialSectionId={typeof session?.section_data._questionnaire_current_section === 'string' ? session.section_data._questionnaire_current_section : undefined}
                initialItemId={typeof session?.section_data._questionnaire_current_item === 'string' ? session.section_data._questionnaire_current_item : undefined}
                onChange={setAnswers} onSave={(sectionId, itemId) => updateLocalDraft('questionnaire', sectionId, itemId)}
                onExit={async (sectionId, itemId) => { await updateLocalDraft('questionnaire', sectionId, itemId); navigate(newAssistantRoute('/projetos')); }}
                onBack={async () => { await updateLocalDraft('start'); setActiveKey('start'); }}
                onContinue={async () => { await updateLocalDraft('project'); setActiveKey('project'); }} />
            : <div className="assistant-next-project-placeholder">
                {currentStep.key === 'start' && <ProjectStart title={title} disabled={readOnly || saving}
                  onTitleChange={setTitle} source={startSource} onSourceChange={setStartSource}
                  text={startText} onTextChange={setStartText}
                  file={startFile} onFileChange={setStartFile} includeForm={includeForm}
                  onCancel={() => navigate(newAssistantRoute('/projetos'))}
                  onContinue={() => { void goTo(steps[Math.min(activeStep + 1, steps.length - 1)].key); }} />}
                {currentStep.key === 'questionnaire' && <Alert severity="info">Esta etapa está em desenvolvimento.</Alert>}
                {currentStep.key === 'project' && <ProjectWriting />}
                {currentStep.key === 'review' && <ProjectReview disabled={saving}
                  onReviewQuestionnaire={includeForm ? () => { void goTo('questionnaire'); } : undefined}
                  onReviewProject={() => { void goTo('project'); }}
                  questionnaire={boundForm ? { definition: boundForm.definition_json, answers } : null}
                  hasProjectContent={hasProjectContent} />}
                {currentStep.key === 'data_engineering' && <DataEngineering />}
              </div>}
      </div>
    {navigation}
  </>;

  return <div className="assistant-next-page assistant-next-page--project">
    {header}
    {/* A revisão traz os próprios cartões; as demais etapas usam o cartão único. */}
    {currentStep.key === 'review' ? content : <Card variant="outlined" className="assistant-next-project-card">{content}</Card>}
  </div>;
}
