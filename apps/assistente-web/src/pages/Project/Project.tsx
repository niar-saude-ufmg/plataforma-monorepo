import './Project.scss';
import { useCallback, useEffect, useRef, useState } from 'react';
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
  runProjectQualityCheck, createProjectCleaning, getProjectCleaning, submitProjectForReview,
} from '../../store/projects/projects.api';
import { clearProjectsError, setLinkedCleaning, setSelectedProject } from '../../store/projects/projects.slice';
import {
  generateCleaningScript, generateInitialCleaningScript, getCleaning, getCleaningVersions, restoreCleaningVersion,
  saveCleaningVersion, sendCleaningChat, startCleaningKickoff, startNewCleaningVersion,
  updateCleaning, validateCleaningScript,
} from '../../store/cleaning/cleaning.api';
import { clearCleaningError } from '../../store/cleaning/cleaning.slice';
import { selectCleaningVersions, selectCleaningVersionsOperation, selectCleaningChatOperation, selectCleaningKickoffOperation, selectCleaningSaveOperation, selectCleaningScriptOperation, selectCleaningValidationOperation } from '../../store/cleaning/cleaning.selectors';
import { getDatasetSchema, getDatasets } from '../../store/datasets/datasets.api';
import { clearDatasetSchema } from '../../store/datasets/datasets.slice';
import { selectDatasetSchema, selectDatasetSchemaLoad, selectDatasets, selectDatasetsCatalogLoad } from '../../store/datasets/datasets.selectors';
import {
  selectActiveProjectQuestionnaire, selectCurrentProject, selectLinkedCleaning, selectProjectQuestionnaire,
  selectProjectQuestionnaireOperation, selectProjectLoadOperation, selectProjectSaveOperation,
  selectProjectCreateOperation,
  selectProjectImportOperation,
  selectProjectChatOperation, selectProjectExtractOperation,
  selectProjectQualityOperation,
  selectProjectCleaningOperation, selectProjectDownloadOperation, selectProjectSubmissionOperation,
} from '../../store/projects/projects.selectors';
import { assistantRoute, researcherPlatformRoute } from '../../routes/assistant-routes';
import { useAuth } from '../../context/AuthContext';

export function Project() {
  const navigate = useNavigate();
  const { id } = useParams();
  const dispatch = useAppDispatch();
  const { user } = useAuth();
  const selected = useAppSelector(selectCurrentProject);
  const linkedCleaning = useAppSelector(selectLinkedCleaning);
  const datasets = useAppSelector(selectDatasets);
  const datasetSchema = useAppSelector(selectDatasetSchema);
  const datasetsOperation = useAppSelector(selectDatasetsCatalogLoad);
  const datasetSchemaOperation = useAppSelector(selectDatasetSchemaLoad);
  const cleaningVersions = useAppSelector(selectCleaningVersions);
  const cleaningVersionsOperation = useAppSelector(selectCleaningVersionsOperation);
  const cleaningChatOperation = useAppSelector(selectCleaningChatOperation);
  const cleaningKickoffOperation = useAppSelector(selectCleaningKickoffOperation);
  const cleaningSaveOperation = useAppSelector(selectCleaningSaveOperation);
  const cleaningScriptOperation = useAppSelector(selectCleaningScriptOperation);
  const cleaningValidationOperation = useAppSelector(selectCleaningValidationOperation);
  const projectCleaningOperation = useAppSelector(selectProjectCleaningOperation);
  const projectDownloadOperation = useAppSelector(selectProjectDownloadOperation);
  const projectSubmissionOperation = useAppSelector(selectProjectSubmissionOperation);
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
  const engineeringLoadId = useRef<number | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  sessionRef.current = session;

  useEffect(() => {
    let cancelled = false;
    sessionRef.current = null;
    dispatch(setSelectedProject(null));
    dispatch(setLinkedCleaning(null));
    dispatch(clearDatasetSchema());
    dispatch(clearCleaningError());
    engineeringLoadId.current = null;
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

  useEffect(() => {
    const projectId = session?.id;
    if (!projectId || session?.section_data._assistant_step !== 'data_engineering' || engineeringLoadId.current === projectId) return;
    engineeringLoadId.current = projectId;
    if (datasetsOperation.status === 'idle') void dispatch(getDatasets());
    if (linkedCleaning?.linked_project_id === projectId) {
      if (linkedCleaning.dataset_id) void dispatch(getDatasetSchema(linkedCleaning.dataset_id));
      void dispatch(getCleaningVersions(linkedCleaning.id));
      return;
    }
    dispatch(clearDatasetSchema());
    void dispatch(createProjectCleaning(projectId)).unwrap().then((cleaning) => {
      dispatch(setLinkedCleaning(cleaning));
      if (cleaning.dataset_id) void dispatch(getDatasetSchema(cleaning.dataset_id));
      void dispatch(getCleaningVersions(cleaning.id));
    }).catch(() => {
      engineeringLoadId.current = null;
    });
  }, [dispatch, session?.id, session?.section_data._assistant_step, datasetsOperation.status, linkedCleaning]);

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
    if (!id) navigate(assistantRoute(`/projetos/${saved.id}`), { replace: true });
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

  const onLoadDatasets = useCallback(() => {
    void dispatch(getDatasets());
  }, [dispatch]);
  const onSessionChange = useCallback((cleaning: WizardSession) => {
    dispatch(setLinkedCleaning(cleaning));
  }, [dispatch]);
  const onUpdateCleaning = useCallback(async (data: Record<string, unknown>) => {
    if (!linkedCleaning) throw new Error('A sessão de engenharia de dados ainda não foi carregada.');
    const updated = await dispatch(updateCleaning({ id: linkedCleaning.id, data })).unwrap();
    dispatch(setLinkedCleaning(updated));
    return updated;
  }, [dispatch, linkedCleaning]);
  const onSelectDataset = useCallback(async (datasetId: number) => {
    const updated = await onUpdateCleaning({ dataset_id: datasetId, current_step: 'select_dataset' });
    dispatch(clearDatasetSchema());
    await dispatch(getDatasetSchema(datasetId)).unwrap();
    return updated;
  }, [dispatch, onUpdateCleaning]);
  const onStartPlanning = useCallback(async () => {
    if (!linkedCleaning) throw new Error('A sessão de engenharia de dados ainda não foi carregada.');
    await dispatch(startCleaningKickoff(linkedCleaning.id)).unwrap();
    const updated = await dispatch(getCleaning(linkedCleaning.id)).unwrap();
    dispatch(setLinkedCleaning(updated));
    return updated;
  }, [dispatch, linkedCleaning]);
  const onSendCleaningMessage = useCallback(async (content: string) => {
    if (!linkedCleaning) throw new Error('A sessão de engenharia de dados ainda não foi carregada.');
    await dispatch(sendCleaningChat({ id: linkedCleaning.id, content })).unwrap();
    const updated = await dispatch(getCleaning(linkedCleaning.id)).unwrap();
    dispatch(setLinkedCleaning(updated));
    return updated;
  }, [dispatch, linkedCleaning]);
  const onGenerateCleaningScript = useCallback(async () => {
    if (!linkedCleaning) throw new Error('A sessão de engenharia de dados ainda não foi carregada.');
    await dispatch(generateCleaningScript(linkedCleaning.id)).unwrap();
    const updated = await dispatch(getCleaning(linkedCleaning.id)).unwrap();
    dispatch(setLinkedCleaning(updated));
    return updated;
  }, [dispatch, linkedCleaning]);
  const onGenerateInitialCleaningScript = useCallback(async () => {
    if (!linkedCleaning) throw new Error('A sessão de engenharia de dados ainda não foi carregada.');
    await dispatch(generateInitialCleaningScript(linkedCleaning.id)).unwrap();
    const updated = await dispatch(getCleaning(linkedCleaning.id)).unwrap();
    dispatch(setLinkedCleaning(updated));
    return updated;
  }, [dispatch, linkedCleaning]);
  const onValidateCleaningScript = useCallback(async (script: string) => {
    const saved = await onUpdateCleaning({ script_content: script });
    const validation = await dispatch(validateCleaningScript(saved.id)).unwrap();
    const updated = { ...await dispatch(getCleaning(saved.id)).unwrap(), validation_result: validation };
    dispatch(setLinkedCleaning(updated));
    return updated;
  }, [dispatch, onUpdateCleaning]);
  const onLoadCleaningVersions = useCallback(() => {
    if (linkedCleaning) void dispatch(getCleaningVersions(linkedCleaning.id));
  }, [dispatch, linkedCleaning]);
  const onSaveCleaningVersion = useCallback(async (label: string, notes: string) => {
    if (!linkedCleaning) throw new Error('A sessão de engenharia de dados ainda não foi carregada.');
    return dispatch(saveCleaningVersion({ id: linkedCleaning.id, data: { label, notes } })).unwrap();
  }, [dispatch, linkedCleaning]);
  const onStartNewCleaningVersion = useCallback(async (saveCurrent: boolean, currentLabel: string, notes: string) => {
    if (!linkedCleaning) throw new Error('A sessão de engenharia de dados ainda não foi carregada.');
    const updated = await dispatch(startNewCleaningVersion({
      id: linkedCleaning.id, data: { save_current: saveCurrent, current_label: currentLabel, notes },
    })).unwrap();
    dispatch(setLinkedCleaning(updated));
    return updated;
  }, [dispatch, linkedCleaning]);
  const onRestoreCleaningVersion = useCallback(async (versionId: number) => {
    if (!linkedCleaning) throw new Error('A sessão de engenharia de dados ainda não foi carregada.');
    const updated = await dispatch(restoreCleaningVersion({ id: linkedCleaning.id, versionId })).unwrap();
    dispatch(setLinkedCleaning(updated));
    return updated;
  }, [dispatch, linkedCleaning]);
  const onSubmitProject = useCallback(async () => {
    if (!session) throw new Error('Salve o projeto antes de enviar para avaliação.');
    await dispatch(submitProjectForReview(session.id)).unwrap();
    await dispatch(getProject(session.id)).unwrap();
    if (linkedCleaning) {
      const updated = await dispatch(getProjectCleaning(session.id)).unwrap();
      dispatch(setLinkedCleaning(updated));
      void dispatch(getCleaningVersions(updated.id));
    }
  }, [dispatch, linkedCleaning, session]);

  const loading = Boolean(id)
    ? (!session && loadOperation.status !== 'failed') || loadOperation.status === 'pending'
      || (questionnaireOperation.status !== 'succeeded' && questionnaireOperation.status !== 'failed')
    : !session && questionnaireOperation.status === 'pending';
  const saving = saveOperation.status === 'pending' || createOperation.status === 'pending' || importOperation.status === 'pending';
  const isEngineeringStep = session?.section_data._assistant_step === 'data_engineering';
  const engineeringError = isEngineeringStep
    ? projectCleaningOperation.error ?? datasetsOperation.error ?? datasetSchemaOperation.error ?? cleaningSaveOperation.error
      ?? cleaningChatOperation.error ?? cleaningKickoffOperation.error ?? cleaningScriptOperation.error
      ?? cleaningValidationOperation.error ?? cleaningVersionsOperation.error ?? projectDownloadOperation.error
    : null;
  const apiError = extractOperation.error ?? importOperation.error ?? saveOperation.error ?? createOperation.error
    ?? loadOperation.error ?? questionnaireOperation.error ?? engineeringError;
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
    onRetryQualityCheck: runQualityCheck,
    loading, saving,
    apiError: apiError?.message,
    canRetry: loadOperation.status === 'failed' || questionnaireOperation.status === 'failed' || qualityOperation.status === 'failed'
      || (isEngineeringStep && (projectCleaningOperation.status === 'failed' || datasetsOperation.status === 'failed' || datasetSchemaOperation.status === 'failed'
        || cleaningScriptOperation.status === 'failed' || cleaningKickoffOperation.status === 'failed')),
    onRetry: () => {
      if (sessionRef.current && qualityOperation.status === 'failed') {
        void dispatch(runProjectQualityCheck(sessionRef.current.id));
      } else if (sessionRef.current && questionnaireOperation.status === 'failed') {
        void dispatch(getProjectQuestionnaire(sessionRef.current.id));
      } else if (isEngineeringStep && cleaningKickoffOperation.status === 'failed' && linkedCleaning) {
        void dispatch(startCleaningKickoff(linkedCleaning.id)).unwrap()
          .then(() => dispatch(getCleaning(linkedCleaning.id)).unwrap())
          .then((updated) => dispatch(setLinkedCleaning(updated)))
          .catch(() => undefined);
      } else if (isEngineeringStep && cleaningScriptOperation.status === 'failed' && linkedCleaning) {
        const retryScript = linkedCleaning.script_content.trim()
          ? dispatch(generateCleaningScript(linkedCleaning.id))
          : dispatch(generateInitialCleaningScript(linkedCleaning.id));
        void retryScript.unwrap().then(() => dispatch(getCleaning(linkedCleaning.id)).unwrap())
          .then((updated) => dispatch(setLinkedCleaning(updated)))
          .catch(() => undefined);
      } else if (sessionRef.current && projectCleaningOperation.status === 'failed') {
        void dispatch(createProjectCleaning(sessionRef.current.id));
      } else if (datasetsOperation.status === 'failed') {
        onLoadDatasets();
      } else if (datasetSchemaOperation.status === 'failed' && linkedCleaning?.dataset_id) {
        void dispatch(getDatasetSchema(linkedCleaning.dataset_id));
      } else {
        setRetryCount((count) => count + 1);
      }
    },
    onNavigateToProjects: () => navigate(assistantRoute('/projetos')),
    onNavigateToPlatform: () => navigate(researcherPlatformRoute('projetos')),
    onSaveDraft: persistDraft,
    onImport: importContent,
    dataEngineering: {
      session: linkedCleaning,
      datasets,
      schema: datasetSchema,
      versions: cleaningVersions,
      datasetsOperation,
      schemaOperation: datasetSchemaOperation,
      cleaningOperation: projectCleaningOperation.status === 'pending' ? projectCleaningOperation : cleaningSaveOperation,
      planningOperation: cleaningChatOperation.status === 'pending' ? cleaningChatOperation : cleaningKickoffOperation,
      scriptOperation: cleaningScriptOperation,
      validationOperation: cleaningValidationOperation,
      versionsOperation: cleaningVersionsOperation,
      submissionOperation: projectSubmissionOperation,
      onLoadDatasets,
      onSelectDataset,
      onSessionChange,
      onUpdateSession: onUpdateCleaning,
      onStartPlanning,
      onSendMessage: onSendCleaningMessage,
      onGenerateScript: onGenerateCleaningScript,
      onGenerateInitialScript: onGenerateInitialCleaningScript,
      onValidateScript: onValidateCleaningScript,
      onLoadVersions: onLoadCleaningVersions,
      onSaveVersion: onSaveCleaningVersion,
      onStartNewVersion: onStartNewCleaningVersion,
      onRestoreVersion: onRestoreCleaningVersion,
      onSubmit: onSubmitProject,
    },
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
