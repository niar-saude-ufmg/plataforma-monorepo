import './Project.scss';
import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Alert, Button, Card, PageIntro, Stepper } from '@niar/ui';
import { StepNavigation } from '../../components/StepNavigation';
import { useProjectSteps } from './Project.steps';
import type { WizardSession } from '../../types/assistant.types';
import type { AssistantMessage } from '../../types/assistant.types';
import type { UseProjectArgs } from '../../hooks/use-project/use-project';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import {
  createProject, getActiveProjectQuestionnaire, getProject, getProjectQuestionnaire, importProjectDocx,
  importProjectText, saveProjectDraft, sendAdvisoryChat, sendProjectChat, extractProjectSection,
  runProjectQualityCheck,
} from '../../store/projects/projects.api';
import { clearProjectsError, setSelectedProject } from '../../store/projects/projects.slice';
import {
  selectActiveProjectQuestionnaire, selectCurrentProject, selectProjectQuestionnaire,
  selectProjectQuestionnaireOperation, selectProjectLoadOperation, selectProjectSaveOperation,
  selectProjectCreateOperation,
  selectProjectImportOperation,
  selectProjectChatOperation, selectProjectExtractOperation,
  selectProjectQualityOperation,
} from '../../store/projects/projects.selectors';
import { newAssistantRoute, researcherPlatformRoute } from '../../routes/assistant-routes';
import { useAuth } from '../../context/AuthContext';

export function Project() {
  const navigate = useNavigate();
  const { id } = useParams();
  const dispatch = useAppDispatch();
  const { user } = useAuth();
  const selected = useAppSelector(selectCurrentProject);
  const session = id && selected?.id !== Number(id) ? null : selected;
  const questionnairePreview = useAppSelector(selectActiveProjectQuestionnaire);
  const questionnaire = useAppSelector(selectProjectQuestionnaire);
  const questionnaireOperation = useAppSelector(selectProjectQuestionnaireOperation);
  const loadOperation = useAppSelector(selectProjectLoadOperation);
  const saveOperation = useAppSelector(selectProjectSaveOperation);
  const createOperation = useAppSelector(selectProjectCreateOperation);
  const importOperation = useAppSelector(selectProjectImportOperation);
  const chatOperation = useAppSelector(selectProjectChatOperation);
  const extractOperation = useAppSelector(selectProjectExtractOperation);
  const qualityOperation = useAppSelector(selectProjectQualityOperation);
  const sessionRef = useRef<WizardSession | null>(session);
  const creation = useRef<Promise<WizardSession> | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  sessionRef.current = session;

  useEffect(() => {
    let cancelled = false;
    sessionRef.current = null;
    dispatch(setSelectedProject(null));
    dispatch(clearProjectsError());
    if (!id) {
      void dispatch(getActiveProjectQuestionnaire());
      return;
    }
    void dispatch(getProject(Number(id))).then((result) => {
      if (!cancelled && getProject.fulfilled.match(result)) {
        void dispatch(getProjectQuestionnaire(result.payload.id));
      }
    });
    return () => { cancelled = true; };
  }, [dispatch, id, retryCount]);

  const ensureSession = async (title: string): Promise<WizardSession> => {
    let current = sessionRef.current;
    if (!current) {
      if (!creation.current) creation.current = dispatch(createProject(title)).unwrap();
      try {
        current = await creation.current;
        sessionRef.current = current;
      } finally {
        creation.current = null;
      }
      await dispatch(getProjectQuestionnaire(current.id)).unwrap();
    }
    return current;
  };

  const persistDraft: UseProjectArgs['onSaveDraft'] = async (title, step, data) => {
    const current = await ensureSession(title);
    const saved = await dispatch(saveProjectDraft({
      id: current.id,
      data: {
        title,
        current_step: current.current_step,
        section_data: { ...data, _assistant_step: step },
      },
    })).unwrap();
    sessionRef.current = saved;
    if (!id) navigate(newAssistantRoute(`/projetos/${saved.id}`), { replace: true });
    return saved;
  };

  const importContent = async (source: 'text' | 'docx', content: string | File) => {
    const current = await ensureSession(sessionRef.current?.title ?? project.title);
    const imported = source === 'text'
      ? await dispatch(importProjectText({ id: current.id, fullText: content as string })).unwrap()
      : await dispatch(importProjectDocx({ id: current.id, file: content as File })).unwrap();
    sessionRef.current = imported;
    dispatch(setSelectedProject(imported));
  };

  const addChatExchange = (reply: AssistantMessage, content: string, channel: 'intake' | 'advisory', sectionKey?: string) => {
    const current = sessionRef.current;
    if (!current) return reply;
    const userMessage: AssistantMessage = {
      id: -Date.now(),
      role: 'user',
      content,
      created_at: new Date().toISOString(),
      channel,
      section_key: sectionKey ?? null,
    };
    const updated = { ...current, messages: [...current.messages, userMessage, reply] };
    sessionRef.current = updated;
    dispatch(setSelectedProject(updated));
    return reply;
  };

  const sendSectionMessage = async (sectionKey: string, content: string) => {
    const current = sessionRef.current;
    if (!current) throw new Error('Salve o projeto antes de conversar com o assistente da seção.');
    const reply = await dispatch(sendProjectChat({ id: current.id, content })).unwrap();
    return addChatExchange(reply, content, 'intake', sectionKey);
  };

  const sendGeneralMessage = async (content: string) => {
    const current = sessionRef.current;
    if (!current) throw new Error('Salve o projeto antes de conversar com o assistente geral.');
    const reply = await dispatch(sendAdvisoryChat({ id: current.id, content })).unwrap();
    return addChatExchange(reply, content, 'advisory');
  };

  const generateSectionDraft = async (sectionKey: string) => {
    const current = sessionRef.current;
    if (!current) throw new Error('Salve o projeto antes de gerar uma sugestão.');
    return dispatch(extractProjectSection({ id: current.id, sectionKey })).unwrap();
  };

  const runQualityCheck = () => {
    const current = sessionRef.current;
    if (current) void dispatch(runProjectQualityCheck(current.id));
  };

  const loading = Boolean(id)
    ? (!session && loadOperation.status !== 'failed') || loadOperation.status === 'pending'
      || (questionnaireOperation.status !== 'succeeded' && questionnaireOperation.status !== 'failed')
    : !session && questionnaireOperation.status === 'pending';
  const saving = saveOperation.status === 'pending' || createOperation.status === 'pending' || importOperation.status === 'pending';
  const apiError = extractOperation.error ?? importOperation.error ?? saveOperation.error ?? createOperation.error ?? loadOperation.error ?? questionnaireOperation.error;
  const { project, stepViews, stepConfig } = useProjectSteps({
    id, session, questionnaire, questionnairePreview,
    questionnaireResearcher: {
      fullName: user?.full_name ?? '',
      institution: user?.profile?.institution,
      organizationalUnit: user?.profile?.organizational_unit,
    },
    assistantPending: chatOperation.status === 'pending' || extractOperation.status === 'pending' || saving,
    onSendSectionMessage: sendSectionMessage,
    onSendGeneralMessage: sendGeneralMessage,
    onGenerateSectionDraft: generateSectionDraft,
    qualityOperation,
    onRunQualityCheck: runQualityCheck,
    loading, saving,
    apiError: apiError?.message,
    canRetry: loadOperation.status === 'failed' || questionnaireOperation.status === 'failed' || qualityOperation.status === 'failed',
    onRetry: () => {
      if (sessionRef.current && qualityOperation.status === 'failed') {
        void dispatch(runProjectQualityCheck(sessionRef.current.id));
      } else if (sessionRef.current && questionnaireOperation.status === 'failed') {
        void dispatch(getProjectQuestionnaire(sessionRef.current.id));
      } else {
        setRetryCount((count) => count + 1);
      }
    },
    onNavigateToProjects: () => navigate(newAssistantRoute('/projetos')),
    onNavigateToPlatform: () => navigate(researcherPlatformRoute('projetos')),
    onSaveDraft: persistDraft,
    onImport: importContent,
  });
  const { currentStep, steps } = project;
  const StepContainer = stepConfig.unframed ? 'div' : Card;
  const activeStepView = stepViews[currentStep.key];
  const stepNavigation = activeStepView.navigation;

  return <div className="assistant-next-page assistant-next-page--project">
    <PageIntro
      title={stepConfig.title ?? (project.session ? project.title || 'Projeto' : 'Novo projeto')}
      description={activeStepView.description ?? stepConfig.description}
    />
    <div className="assistant-next-project-stepper">
      <Stepper
        variant="clickable"
        aria-label="Etapas do projeto"
        activeStep={project.activeStep}
        steps={steps.map(({ label }, index) => ({
          label,
          controls: 'assistant-next-project-step',
          disabled: project.loading || project.saving || index > project.furthestStep,
        }))}
        onStepChange={(index) => {
          const step = steps[index];
          if (!step) return;
          if (index > project.furthestStep || index === project.activeStep) return;
          void project.goToStep(step.key);
        }}
      />
    </div>
    {project.error && <Alert
      severity="error"
      action={project.canRetry ? <Button color="danger" size="small" onClick={project.retry}>Tentar novamente</Button> : undefined}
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
    {stepConfig.navigationMode !== 'internal' && <div className={currentStep.key === 'project' ? 'assistant-next-writing-navigation' : undefined}>
      <StepNavigation
        disabled={project.loading || project.saving}
        nextDisabled={project.loading || project.activeStep === steps.length - 1}
        onBack={stepNavigation?.onBack ?? project.goBack}
        onSaveAndExit={stepNavigation ? undefined : project.saveAndExit}
        onExit={stepNavigation?.onExit}
        exitLabel={stepNavigation?.exitLabel}
        nextLabel={stepNavigation?.nextLabel}
        nextDescription={stepNavigation?.nextDescription}
        onNext={stepNavigation?.onNext ?? project.goNext}
      />
    </div>}
  </div>;
}
