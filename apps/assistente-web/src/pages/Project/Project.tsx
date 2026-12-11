import './Project.scss';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Alert, Button, Card, PageIntro, Stepper } from '@niar/ui';
import { StepNavigation } from '../../components/StepNavigation';
import type { ProjectQuestionnaireResponse } from '@niar/contracts';
import { useProjectSteps } from './Project.steps';
import type { WizardSession } from '../../types/assistant.types';
import { toApiError } from '../../services/http';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { getActiveProjectQuestionnaire, getProject, getProjectQuestionnaire } from '../../store/projects/projects.api';
import { selectActiveProjectQuestionnaire, selectProjectQuestionnaireOperation } from '../../store/projects/projects.selectors';
import { newAssistantRoute } from '../../routes/assistant-routes';

export function Project() {
  const navigate = useNavigate();
  const { id } = useParams();
  const dispatch = useAppDispatch();
  const questionnairePreview = useAppSelector(selectActiveProjectQuestionnaire);
  const questionnaireOperation = useAppSelector(selectProjectQuestionnaireOperation);
  const [session, setSession] = useState<WizardSession | null>(null);
  const [questionnaire, setQuestionnaire] = useState<ProjectQuestionnaireResponse | null>(null);
  const [loadingSession, setLoadingSession] = useState(Boolean(id));
  const [apiError, setApiError] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let cancelled = false;
    if (!id) {
      setSession(null);
      setQuestionnaire(null);
      setLoadingSession(false);
      setApiError('');
      void dispatch(getActiveProjectQuestionnaire());
      return;
    }

    setLoadingSession(true);
    setSession(null);
    setQuestionnaire(null);
    setApiError('');
    const load = async () => {
      try {
        if (!/^[1-9]\d*$/.test(id)) throw new Error('Projeto inválido.');
        const loadedSession = await dispatch(getProject(Number(id))).unwrap();
        const loadedQuestionnaire = await dispatch(getProjectQuestionnaire(loadedSession.id)).unwrap();
        if (cancelled) return;
        setSession(loadedSession);
        setQuestionnaire(loadedQuestionnaire);
      } catch (cause) {
        if (!cancelled) setApiError(toApiError(cause, 'Falha ao carregar o projeto.').message);
      } finally {
        if (!cancelled) setLoadingSession(false);
      }
    };
    void load();
    return () => { cancelled = true; };
  }, [dispatch, id, retryCount]);

  const loading = Boolean(id) && loadingSession;
  const formError = !id && questionnaireOperation.status === 'failed' ? questionnaireOperation.error?.message : undefined;
  const { project, stepViews, stepConfig } = useProjectSteps({
    id,
    session,
    questionnaire,
    questionnairePreview,
    loading,
    apiError: apiError || formError,
    canRetry: Boolean(formError || (id && !session)),
    onRetry: () => setRetryCount((count) => count + 1),
    onNavigateToProjects: () => navigate(newAssistantRoute('/projetos')),
  });
  const { currentStep, steps } = project;
  const StepContainer = stepConfig.unframed ? 'div' : Card;
  const activeStepView = stepViews[currentStep.key];
  const writingNavigation = stepConfig.navigationMode === 'project' ? activeStepView.navigation : undefined;

  return <div className="assistant-next-page assistant-next-page--project">
    <PageIntro
      title={stepConfig.title ?? (project.session ? project.title || 'Projeto' : 'Novo projeto')}
      description={stepConfig.description}
    />
    <div className="assistant-next-project-stepper">
      <Stepper
        variant="clickable"
        aria-label="Etapas do projeto"
        activeStep={project.activeStep}
        steps={steps.map(({ label }) => ({ label, controls: 'assistant-next-project-step', disabled: project.loading }))}
        onStepChange={(index) => { const step = steps[index]; if (step) void project.goToStep(step.key); }}
      />
    </div>
    {project.error && <Alert
      severity="error"
      action={project.canRetry ? <Button size="small" onClick={project.retry}>Tentar novamente</Button> : undefined}
    >{project.error}</Alert>}
    <StepContainer
      {...(stepConfig.unframed ? {} : { variant: 'outlined' as const })}
      className={stepConfig.unframed ? undefined : 'assistant-next-project-card'}
    >
      <div id="assistant-next-project-step" aria-busy={project.loading || project.saving}>
        {project.loading ? <p role="status">Carregando o projeto e seu formulário...</p>
          : <div className="assistant-next-project-placeholder">{activeStepView.content}</div>}
      </div>
    </StepContainer>
    {stepConfig.navigationMode !== 'questionnaire' && <div className={currentStep.key === 'project' ? 'assistant-next-writing-navigation' : undefined}>
      <StepNavigation
        disabled={project.saving}
        nextDisabled={project.loading || project.activeStep === steps.length - 1}
        onBack={writingNavigation?.onBack ?? project.goBack}
        onSaveAndExit={writingNavigation ? undefined : project.saveAndExit}
        onExit={writingNavigation?.onExit}
        exitLabel={writingNavigation?.exitLabel}
        nextLabel={writingNavigation?.nextLabel}
        nextDescription={writingNavigation?.nextDescription}
        onNext={writingNavigation?.onNext ?? project.goNext}
      />
    </div>}
  </div>;
}
