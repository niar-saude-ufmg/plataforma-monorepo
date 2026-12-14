import { useCallback, useEffect, useId, useRef, useState } from 'react';
import type { ChatMessage } from '@niar/ui';
import type { CleaningVersion, DatasetSchema, DatasetSummary, WizardSession } from '../../types/assistant.types';
import type { OperationState } from '../../types/api.types';
import type { CatalogState, LocalVersion, ScriptValidationResult } from '../../components/DataEngineering/DataEngineering.types';
import type { SubmissionStatus } from '../../components/DataEngineering/ProjectSubmission.types';
import { DATA_ENGINEERING_STEPS } from './use-project-data-engineering.steps';
import type { ProjectContext, ProjectStageResult } from '../use-project/use-project.types';

export type DataEngineeringDialog = 'generate' | 'replan' | 'restore' | null;

const STEP_INDEX_BY_KEY: Record<string, number> = {
  select_dataset: 0,
  schema_explore: 1,
  discussion: 2,
  script_draft: 3,
  validation: 4,
  export: 5,
};
const STEP_KEYS = ['select_dataset', 'schema_explore', 'discussion', 'script_draft', 'validation', 'export'];

function getPersistedStepIndex(sessionStep: string | undefined, projectStep: unknown) {
  const projectIndex = typeof projectStep === 'string' ? STEP_INDEX_BY_KEY[projectStep] : undefined;
  if (projectIndex !== undefined) return projectIndex;
  return sessionStep ? STEP_INDEX_BY_KEY[sessionStep] ?? 0 : 0;
}

export type ProjectDataEngineeringOptions = {
  session: WizardSession | null;
  datasets: DatasetSummary[];
  schema: DatasetSchema | null;
  versions: CleaningVersion[];
  datasetsOperation: OperationState;
  schemaOperation: OperationState;
  cleaningOperation: OperationState;
  planningOperation: OperationState;
  scriptOperation: OperationState;
  validationOperation: OperationState;
  versionsOperation: OperationState;
  submissionOperation: OperationState;
  onLoadDatasets: () => void;
  onSelectDataset: (datasetId: number) => Promise<WizardSession>;
  onSessionChange: (session: WizardSession) => void;
  onUpdateSession: (data: Record<string, unknown>) => Promise<WizardSession>;
  onStartPlanning: () => Promise<WizardSession>;
  onSendMessage: (content: string) => Promise<WizardSession>;
  onGenerateScript: () => Promise<WizardSession>;
  onGenerateInitialScript: () => Promise<WizardSession>;
  onValidateScript: (script: string) => Promise<WizardSession>;
  onLoadVersions: () => void;
  onSaveVersion: (label: string, notes: string) => Promise<CleaningVersion>;
  onStartNewVersion: (saveCurrent: boolean, currentLabel: string, notes: string) => Promise<WizardSession>;
  onRestoreVersion: (versionId: number) => Promise<WizardSession>;
  onSubmit: () => Promise<void>;
  submissionReview: {
    revisionRequested: boolean;
    projectPending: boolean;
    projectRequiredPending: boolean;
    questionnairePending: boolean;
    questionnaireRequiredPending: boolean;
    onReviewDetails: () => void;
  };
};

export function useProjectDataEngineering({ project, ...options }: ProjectDataEngineeringOptions & { project: ProjectContext }) {
  const panelId = useId();
  const [step, setStep] = useState(() => getPersistedStepIndex(
    options.session?.current_step,
    project.session?.section_data._engineering_step,
  ));
  const previousStep = useRef(step);
  const [messages, setMessages] = useState<ChatMessage[]>(options.session?.messages ?? []);
  const [chatError, setChatError] = useState('');
  const [validatedScript, setValidatedScript] = useState<string | null>(null);
  const [referenceId, setReferenceId] = useState<number | null>(null);
  const [savedVersionOverride, setSavedVersionOverride] = useState<LocalVersion | null>(null);
  const [savedAtCurrentDraft, setSavedAtCurrentDraft] = useState(false);
  const [target, setTarget] = useState('');
  const [scriptStatus, setScriptStatus] = useState<'draft' | 'saved' | 'restored'>('draft');
  const [dialog, setDialog] = useState<DataEngineeringDialog>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'saved' | 'restored' | 'generated' | 'replanned'; version?: number } | null>(null);
  const hasPendingRevision = project.session?.submission?.revision_request != null;
  const [submission, setSubmission] = useState<SubmissionStatus>(() => project.session?.submission && !hasPendingRevision ? 'sent' : 'idle');

  useEffect(() => {
    setSubmission(project.session?.submission && !hasPendingRevision ? 'sent' : 'idle');
  }, [project.session?.id, project.session?.submission?.project_version_id, hasPendingRevision]);

  useEffect(() => {
    const persistedStep = getPersistedStepIndex(
      options.session?.current_step,
      project.session?.section_data._engineering_step,
    );
    if (persistedStep !== step) setStep(persistedStep);
    if (options.session) setMessages(options.session.messages);
  }, [options.session?.id, options.session?.current_step, options.session?.messages, project.session?.section_data._engineering_step]);

  useEffect(() => {
    if (!options.session) return;
    setValidatedScript(parseValidation(options.session.validation_result) ? options.session.script_content : null);
  }, [options.session?.id]);

  const kickoffSession = useRef<number | null>(null);
  useEffect(() => {
    const session = options.session;
    if (step !== 2 || !session || session.messages.length || options.planningOperation.status === 'pending'
      || kickoffSession.current === session.id) return;
    kickoffSession.current = session.id;
    setChatError('');
    void options.onStartPlanning().then((updated) => {
      options.onSessionChange(updated);
    }).catch(() => {
      kickoffSession.current = session.id;
    });
  }, [step, options.session?.id, options.session?.messages.length, options.planningOperation.status, options.onSessionChange, options.onStartPlanning]);

  const initialScriptSession = useRef<number | null>(null);
  useEffect(() => {
    const current = options.session;
    if (step !== 3 || !current?.linked_project_id || current.script_content.trim()
      || options.scriptOperation.status === 'pending' || initialScriptSession.current === current.id) return;
    initialScriptSession.current = current.id;
    void options.onGenerateInitialScript().then(options.onSessionChange).catch(() => undefined);
  }, [step, options.session?.id, options.session?.linked_project_id, options.session?.script_content, options.scriptOperation.status, options.onGenerateInitialScript, options.onSessionChange]);

  useEffect(() => {
    if (previousStep.current === step) return;
    previousStep.current = step;
    const panel = document.getElementById(panelId);
    panel?.focus({ preventScroll: true });
    panel?.scrollIntoView?.({ block: 'start' });
  }, [panelId, step]);

  const session = options.session;
  const dataset = session?.dataset_id ? String(session.dataset_id) : '';
  const selectedAttributes = project.session?.section_data._engineering_selection;
  const attributes = Array.isArray(selectedAttributes) ? selectedAttributes.filter((entry): entry is string => typeof entry === 'string') : [];
  const script = session?.script_content ?? '';
  const validation = parseValidation(session?.validation_result);
  const validating = options.validationOperation.status === 'pending';
  const apiVersions: LocalVersion[] = options.versions.map((version) => ({
    ...version,
    validation_result: parseValidation(version.validation_result),
  }));
  const versions = savedVersionOverride && !apiVersions.some(({ id }) => id === savedVersionOverride.id)
    ? [savedVersionOverride, ...apiVersions]
    : apiVersions;
  const reference = versions.find(({ id }) => id === referenceId) ?? versions[0];
  const locked = project.saving || busy || validating || submission === 'sending'
    || options.cleaningOperation.status === 'pending' || options.planningOperation.status === 'pending'
    || options.scriptOperation.status === 'pending' || options.versionsOperation.status === 'pending'
    || options.schemaOperation.status === 'pending' || options.submissionOperation.status === 'pending';
  const stale = validation !== null && validatedScript !== script;
  const currentValidation = validatedScript === script ? validation : null;
  const catalog: CatalogState = options.datasetsOperation.status === 'pending' || options.datasetsOperation.status === 'idle' ? 'loading'
    : options.datasetsOperation.status === 'failed' ? 'error'
      : options.datasetsOperation.status === 'succeeded' && options.datasets.length === 0 ? 'empty' : 'ready';
  const schema = options.schema;
  const tables = schema?.tables.map((table) => ({
    name: table.name,
    description: table.description,
    columns: table.columns.map((column) => ({
      name: column.name,
      type: column.data_type,
      key: [column.is_primary_key ? 'PK' : '', column.is_foreign_key ? 'FK' : ''].filter(Boolean).join(' / '),
      description: column.description,
    })),
    samples: table.sample_rows,
  })) ?? [];
  const messageSnapshot = messages.map(({ role, content }) => ({ role, content }));
  const matchesDraft = useCallback((version: LocalVersion) => version.script_content === script
    && JSON.stringify(version.validation_result) === JSON.stringify(currentValidation)
    && JSON.stringify(version.messages_snapshot.map(({ role, content }) => ({ role, content }))) === JSON.stringify(messageSnapshot), [currentValidation, messageSnapshot, script]);
  const changed = savedAtCurrentDraft ? false
    : reference ? !matchesDraft(reference) : Boolean(script || currentValidation || messages.length);
  const restorable = versions.filter((version) => !matchesDraft(version));
  const restoreTarget = versions.find(({ id }) => String(id) === target);

  const resetSubmission = useCallback(() => setSubmission('idle'), []);
  const changeScript = useCallback((value: string) => {
    if (session) options.onSessionChange({ ...session, script_content: value, validation_result: {} });
    setValidatedScript(null);
    setSavedAtCurrentDraft(false);
    resetSubmission();
  }, [options.onSessionChange, resetSubmission, session]);
  const selectDataset = useCallback((value: string) => {
    if (!value) return;
    setSavedAtCurrentDraft(false);
    if (String(session?.dataset_id ?? '') !== value) {
      void project.onSaveDraft('data_engineering', {
        _engineering_step: STEP_KEYS[0],
        _engineering_selection: [],
      }).catch(() => undefined);
    }
    void options.onSelectDataset(Number(value)).then((updated) => {
      options.onSessionChange(updated);
      resetSubmission();
    }).catch(() => undefined);
  }, [options.onSelectDataset, options.onSessionChange, project.onSaveDraft, resetSubmission, session?.dataset_id]);
  const setAttributes = useCallback((value: string[]) => {
    void project.onSaveDraft('data_engineering', {
      _engineering_step: STEP_KEYS[step],
      _engineering_selection: value,
    }).catch(() => undefined);
  }, [project.onSaveDraft, step]);
  const openRestore = useCallback(() => {
    setTarget(String(restorable[0]?.id ?? ''));
    setDialog('restore');
  }, [restorable]);
  const saveVersion = useCallback(async () => {
    if (!session) return;
    try {
      await options.onUpdateSession({ script_content: script });
      const label = `Versão ${versions.length + 1}`;
      const saved = await options.onSaveVersion(label, '');
      options.onLoadVersions();
      setSavedVersionOverride({ ...saved, validation_result: parseValidation(saved.validation_result) });
      setReferenceId(saved.id);
      setSavedAtCurrentDraft(true);
      setScriptStatus('saved');
      setNotice({ kind: 'saved', version: saved.version_number });
    } catch { /* erro da API é exibido pela página */ }
  }, [options.onLoadVersions, options.onSaveVersion, options.onUpdateSession, script, session, versions.length]);
  const confirm = useCallback(async () => {
    if (!session) return;
    setBusy(true);
    try {
      if (dialog === 'restore') {
        const version = versions.find(({ id }) => String(id) === target);
        if (version) {
          const updated = await options.onRestoreVersion(version.id);
          options.onSessionChange(updated);
          setMessages(updated.messages);
          setValidatedScript(parseValidation(updated.validation_result) ? updated.script_content : null);
          setReferenceId(version.id);
          setSavedAtCurrentDraft(true);
          setScriptStatus('restored');
          setNotice({ kind: 'restored', version: version.version_number });
        }
      } else {
        setValidatedScript(null);
        if (dialog === 'generate') {
          const updated = await options.onGenerateScript();
          options.onSessionChange(updated);
          setSavedAtCurrentDraft(false);
          setScriptStatus('draft');
          setNotice({ kind: 'generated' });
        }
        if (dialog === 'replan') {
          await options.onUpdateSession({ script_content: script });
          const updated = await options.onStartNewVersion(true, `Versão ${versions.length + 1}`, '');
          options.onSessionChange(updated);
          options.onLoadVersions();
          kickoffSession.current = null;
          setSavedVersionOverride(null);
          setMessages(updated.messages);
          setChatError('');
          setReferenceId(null);
          setSavedAtCurrentDraft(false);
          setScriptStatus('draft');
          setStep(STEP_INDEX_BY_KEY[updated.current_step] ?? 1);
          setNotice({ kind: 'replanned' });
        }
      }
      resetSubmission();
      setDialog(null);
    } catch { /* erro da API é exibido pela página */ }
    finally { setBusy(false); }
  }, [dialog, options.onGenerateScript, options.onLoadVersions, options.onRestoreVersion, options.onSessionChange, options.onStartNewVersion, options.onUpdateSession, resetSubmission, script, session, target, versions]);
  const validate = useCallback(async () => {
    if (!session) return;
    try {
      await options.onUpdateSession({ script_content: script });
      const updated = await options.onValidateScript(script);
      options.onSessionChange(updated);
      setValidatedScript(script);
      setSavedAtCurrentDraft(false);
      resetSubmission();
    } catch { /* erro da API é exibido pela página */ }
  }, [options.onSessionChange, options.onUpdateSession, options.onValidateScript, resetSubmission, script, session]);
  const submit = useCallback(async () => {
    if (submission === 'sent') return;
    setSubmission('sending');
    try {
      await options.onUpdateSession({ script_content: script });
      await options.onSubmit();
      setSubmission('sent');
    } catch {
      setSubmission('error');
    }
  }, [options.onSubmit, options.onUpdateSession, script, submission]);
  const sendPlanningMessage = useCallback(async (content: string): Promise<ChatMessage> => {
    setChatError('');
    try {
      const updated = await options.onSendMessage(content);
      options.onSessionChange(updated);
      setMessages(updated.messages);
      setSavedAtCurrentDraft(false);
      const reply = [...updated.messages].reverse().find(({ role }) => role === 'assistant');
      if (!reply) throw new Error('O assistente não retornou uma resposta.');
      return reply;
    } catch (error) {
      setChatError(error instanceof Error ? error.message : 'Não foi possível enviar a mensagem.');
      throw error;
    }
  }, [options.onSendMessage, options.onSessionChange]);
  const changeMessages = useCallback((updated: ChatMessage[]) => {
    setMessages(updated);
    setSavedAtCurrentDraft(false);
  }, []);

  const selectStep = (index: number) => {
    if (index > 0 && !dataset) return;
    setStep(index);
    const key = STEP_KEYS[index];
    if (key && session && session.current_step !== key) {
      void options.onUpdateSession({ current_step: key }).then(options.onSessionChange).catch(() => undefined);
    }
  };
  const selectionDraft = (index: number) => ({
    _engineering_step: STEP_KEYS[index],
    _engineering_selection: attributes,
  });

  const stepNavigation = project.createNavigation({
    step: 'data_engineering',
    items: DATA_ENGINEERING_STEPS,
    activeIndex: step,
    // A posição da subetapa também fica persistida no rascunho do projeto.
    getDraft: (item) => selectionDraft(DATA_ENGINEERING_STEPS.indexOf(item as typeof DATA_ENGINEERING_STEPS[number])),
    onSelect: selectStep,
    previousStep: 'review',
    nextStep: 'data_engineering',
  });
  const navigation = {
    ...stepNavigation,
    panelId,
    activeStep: step,
    onStepChange: (index: number) => { if (!locked && (index === 0 || dataset)) void stepNavigation.onSelectStep(index); },
    goToStep: (index: number) => { if (!locked && (index === 0 || dataset)) void stepNavigation.onSelectStep(index); },
    onBack: () => { if (!locked) stepNavigation.onBack(); },
    onNext: async () => {
      if (locked) return;
      if (step === 0 && !dataset) return;
      if (step === 5) await submit();
      else await stepNavigation.onSelectStep(step + 1);
    },
  };

  const props = {
    datasets: options.datasets.map(({ id, name, description }) => ({ id: String(id), name, description })),
    datasetName: options.datasets.find(({ id }) => String(id) === dataset)?.name,
    schemaLoading: options.schemaOperation.status === 'pending',
    tables,
    dataset,
    catalog,
    selectDataset,
    attributes,
    setAttributes,
    messages,
    setMessages: changeMessages,
    chatError,
    setChatError,
    sendPlanningMessage,
    script,
    changeScript,
    onSaveScript: () => {
      if (session) void options.onUpdateSession({ script_content: script }).then(options.onSessionChange).catch(() => undefined);
    },
    generatingScript: options.scriptOperation.status === 'pending',
    validation,
    stale,
    currentValidation,
    validating,
    versions,
    reference,
    changed,
    restorable,
    target,
    setTarget,
    restoreTarget,
    scriptStatus,
    dialog,
    busy,
    locked,
    notice,
    submission,
    saveVersion,
    openRestore,
    confirm,
    validate,
    onRetryCatalog: options.onLoadDatasets,
    onGenerate: () => setDialog('generate'),
    onReplan: () => setDialog('replan'),
    onReviewScript: () => navigation.goToStep(4),
    submissionReview: options.submissionReview,
    onCloseDialog: () => { if (!busy) setDialog(null); },
    onCloseNotice: () => setNotice(null),
  };
  return { props, navigation } satisfies ProjectStageResult<typeof props, typeof navigation>;
}

function parseValidation(value: Record<string, unknown> | null | undefined): ScriptValidationResult | null {
  if (!value || typeof value.valid !== 'boolean') return null;
  return {
    valid: value.valid,
    syntax_ok: value.syntax_ok === true,
    safety_ok: value.safety_ok === true,
    lint_ok: value.lint_ok === true,
    issues: Array.isArray(value.issues) ? value.issues.map(String) : [],
  };
}

export type ProjectDataEngineeringController = ReturnType<typeof useProjectDataEngineering>;
