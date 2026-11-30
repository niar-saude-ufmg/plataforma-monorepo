import './Project.scss';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { reconcileQuestionnaireAnswers } from '@niar/shared';
import type { ProjectQuestionnaireResponse, QuestionnaireDraftAnswersInput } from '@niar/contracts';
import { Alert, Button, Card, Input, PageIntro, Stepper } from '@niar/ui';
import { StepNavigation } from '../../components/StepNavigation';
import { ProjectQuestionnaire } from '../../components/ProjectQuestionnaire';
import { newAssistantRoute } from '../../routes/assistant-routes';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { createProject, getActiveProjectQuestionnaire, getProject, getProjectQuestionnaire, saveProjectDraft } from '../../store/projects/projects.api';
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
  const [titleError, setTitleError] = useState(false);
  const [activeKey, setActiveKey] = useState<ProjectStep>('start');
  const [loadingSession, setLoadingSession] = useState(Boolean(id));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let cancelled = false;
    if (!id) {
      setSession(null); setBoundForm(null); setAnswers(null); setActiveKey('start'); setTitle(''); setError(''); setLoadingSession(false);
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

  const loading = id ? loadingSession : operation.status === 'idle' || operation.status === 'pending';
  const ready = id ? Boolean(session) && !loadingSession : operation.status === 'succeeded';
  const includeForm = session ? boundForm !== null : preview?.is_active === true && preview.use_in_project === true && Boolean(preview.published_at);
  const steps = PROJECT_STEPS.filter(({ key }) => key !== 'questionnaire' || includeForm);
  const activeStep = Math.max(0, steps.findIndex(({ key }) => key === activeKey));
  const currentStep = steps[activeStep];
  const readOnly = session?.submission != null && session.submission.revision_request == null;
  const formError = !id && operation.status === 'failed' ? operation.error?.message : undefined;

  const persist = async (next: ProjectStep, sectionId?: string, itemId?: string) => {
    if (!session || readOnly) return;
    const draft = boundForm && answers ? reconcileQuestionnaireAnswers(boundForm.definition_json, answers) : null;
    try {
      setSaving(true);
      const saved = await dispatch(saveProjectDraft({ id: session.id, data: {
        title: title.trim(), section_data: {
          _assistant_step: next,
          ...(sectionId ? { _questionnaire_current_section: sectionId, _questionnaire_current_item: itemId ?? null } : {}),
          ...(draft ? { _questionnaire: draft } : {}),
        },
      } })).unwrap();
      setSession(saved); if (draft) setAnswers(draft);
    } catch (cause) { throw new Error(toApiError(cause, 'Não foi possível salvar o rascunho.').message); }
    finally { setSaving(false); }
  };

  const goTo = async (next: ProjectStep) => {
    if (saving || !ready) return;
    setError('');
    if (!session && next !== 'start') {
      if (!title.trim()) { setTitleError(true); return; }
      setSaving(true);
      let created: WizardSession | null = null;
      try {
        created = await dispatch(createProject(title.trim())).unwrap();
        const target = created.section_data._project_form_enabled === true ? 'questionnaire' : 'project';
        await dispatch(saveProjectDraft({ id: created.id, data: { section_data: { _assistant_step: target } } })).unwrap();
        navigate(newAssistantRoute(`/projetos/${created.id}`), { replace: true });
      } catch (cause) {
        if (created) navigate(newAssistantRoute(`/projetos/${created.id}`), { replace: true });
        else setError(toApiError(cause, 'Não foi possível criar o projeto.').message);
      } finally { setSaving(false); }
      return;
    }
    try { await persist(next); setActiveKey(next); } catch (cause) { setError(cause instanceof Error ? cause.message : 'Não foi possível salvar.'); }
  };

  return <div className="assistant-next-page assistant-next-page--project">
    <PageIntro title={currentStep.key === 'questionnaire' ? 'Formulário FIAR' : session ? title || 'Projeto' : 'Novo projeto'} description={currentStep.key === 'questionnaire' ? 'Apresente o projeto e as tarefas de IA que serão avaliadas pelo NIAR-Saúde.' : 'Estruture seu projeto de pesquisa com o apoio do assistente.'} />
    <div className="assistant-next-project-stepper">
      <Stepper variant="clickable" aria-label="Etapas do projeto" activeStep={activeStep}
        steps={steps.map(({ label }) => ({ label, controls: 'assistant-next-project-step', disabled: !ready || saving }))}
        onStepChange={(index) => { void goTo(steps[index].key); }} />
    </div>
    {(error || formError) && <Alert severity="error" action={formError || (id && !session) ? <Button size="small" onClick={() => setRetry((value) => value + 1)}>Tentar novamente</Button> : undefined}>{error || formError}</Alert>}
    <Card variant="outlined" className="assistant-next-project-card">
      <div id="assistant-next-project-step" aria-busy={loading || saving}>
        {loading ? <p role="status">Carregando o projeto e seu formulário...</p>
          : currentStep.key === 'questionnaire' && boundForm && answers
            ? <ProjectQuestionnaire key={`${session?.id}-${boundForm.id}`} questionnaire={boundForm} answers={answers} saving={saving} readOnly={readOnly}
                initialSectionId={typeof session?.section_data._questionnaire_current_section === 'string' ? session.section_data._questionnaire_current_section : undefined}
                initialItemId={typeof session?.section_data._questionnaire_current_item === 'string' ? session.section_data._questionnaire_current_item : undefined}
                onChange={setAnswers} onSave={(sectionId, itemId) => persist('questionnaire', sectionId, itemId)}
                onExit={async (sectionId, itemId) => { await persist('questionnaire', sectionId, itemId); navigate(newAssistantRoute('/projetos')); }}
                onBack={async () => { await persist('start'); setActiveKey('start'); }}
                onContinue={async () => { await persist('project'); setActiveKey('project'); }} />
            : <div className="assistant-next-project-placeholder">
                <PageIntro title={currentStep.label} aria-level={2} />
                {currentStep.key === 'start' ? <Input label="Título do projeto" fullWidth required disabled={readOnly || saving}
                  value={title} error={titleError} helperText={titleError ? 'Informe o título do projeto.' : undefined}
                  onChange={(event) => { setTitle(event.target.value); setTitleError(false); }} />
                  : <Alert severity="info">Esta etapa está em desenvolvimento.</Alert>}
              </div>}
      </div>
    </Card>
    {currentStep.key !== 'questionnaire' && <StepNavigation disabled={saving} nextDisabled={!ready || activeStep === steps.length - 1 || readOnly}
      onBack={() => activeStep === 0 ? navigate(newAssistantRoute('/projetos')) : void goTo(steps[activeStep - 1].key)}
      onSaveAndExit={session && !readOnly ? () => { void (async () => { try { await persist(currentStep.key); navigate(newAssistantRoute('/projetos')); } catch (cause) { setError(cause instanceof Error ? cause.message : 'Não foi possível salvar.'); } })(); } : undefined}
      onNext={() => { void goTo(steps[Math.min(activeStep + 1, steps.length - 1)].key); }} />}

  </div>;
}
