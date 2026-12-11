import { useCallback, useEffect, useId, useRef, useState } from 'react';
import type { ChatMessage } from '@niar/ui';
import { datasets, schemas, exampleScript, formatVersionDate, getPlanningMessageFixture, validationFixtures } from '../../components/DataEngineering/DataEngineering.fixtures';
import type { CatalogState, LocalVersion, ScriptValidationResult } from '../../components/DataEngineering/DataEngineering.types';
import type { SubmissionStatus } from '../../components/DataEngineering/ProjectSubmission.types';
import { DATA_ENGINEERING_STEPS } from './use-project-data-engineering.steps';
import type { ProjectContext, ProjectStageResult } from '../use-project/use-project.types';

export type DataEngineeringDialog = 'generate' | 'replan' | 'restore' | null;

export type ProjectDataEngineeringOptions = {
  initialCatalog?: CatalogState;
  initialChatFail?: boolean;
  initialValidationScenario?: 'success' | 'failure';
  initialSubmissionFail?: boolean;
};

export function useProjectDataEngineering({ project, ...options }: ProjectDataEngineeringOptions & { project: ProjectContext }) {
  const panelId = useId();
  const [step, setStep] = useState(0);
  const previousStep = useRef(step);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const [dataset, setDataset] = useState('');
  const [catalog, setCatalog] = useState<CatalogState>(options.initialCatalog ?? 'ready');
  const [attributes, setAttributes] = useState<string[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatFail, setChatFail] = useState(options.initialChatFail ?? false);
  const [chatError, setChatError] = useState('');
  const [script, setScript] = useState('');
  const [validation, setValidation] = useState<ScriptValidationResult | null>(null);
  const [validatedScript, setValidatedScript] = useState<string | null>(null);
  const [validationScenario, setValidationScenario] = useState<'success' | 'failure'>(options.initialValidationScenario ?? 'success');
  const [validating, setValidating] = useState(false);
  const [versions, setVersions] = useState<LocalVersion[]>([]);
  const [referenceId, setReferenceId] = useState<number | null>(null);
  const [target, setTarget] = useState('');
  const [scriptStatus, setScriptStatus] = useState<'draft' | 'saved' | 'restored'>('draft');
  const [dialog, setDialog] = useState<DataEngineeringDialog>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'saved' | 'restored' | 'generated' | 'replanned'; version?: number } | null>(null);
  const [submission, setSubmission] = useState<SubmissionStatus>('idle');
  const [submissionFail, setSubmissionFail] = useState(options.initialSubmissionFail ?? false);

  useEffect(() => () => clearTimeout(timer.current), []);

  useEffect(() => {
    if (previousStep.current === step) return;
    previousStep.current = step;
    const panel = document.getElementById(panelId);
    panel?.focus({ preventScroll: true });
    panel?.scrollIntoView?.({ block: 'start' });
  }, [panelId, step]);

  const reference = versions.find(({ id }) => id === referenceId);
  const locked = project.saving || busy || validating || submission === 'sending';
  const stale = validation !== null && validatedScript !== script;
  const currentValidation = validatedScript === script ? validation : null;
  const messageSnapshot = messages.map(({ role, content }) => ({ role, content }));
  const matchesDraft = useCallback((version: LocalVersion) => version.script_content === script
    && JSON.stringify(version.validation_result) === JSON.stringify(currentValidation)
    && JSON.stringify(version.messages_snapshot) === JSON.stringify(messageSnapshot), [currentValidation, messageSnapshot, script]);
  const changed = reference ? !matchesDraft(reference) : Boolean(script || currentValidation || messages.length);
  const restorable = versions.filter((version) => !matchesDraft(version));
  const restoreTarget = versions.find(({ id }) => String(id) === target);

  const resetSubmission = useCallback(() => setSubmission('idle'), []);
  const changeScript = useCallback((value: string) => {
    setScript(value);
    resetSubmission();
  }, [resetSubmission]);
  const selectDataset = useCallback((value: string) => {
    setDataset(value);
    setAttributes([]);
    resetSubmission();
  }, [resetSubmission]);
  const openRestore = useCallback(() => {
    setTarget(String(restorable[0]?.id ?? ''));
    setDialog('restore');
  }, [restorable]);
  const saveVersion = useCallback(() => {
    const number = versions.length + 1;
    const version: LocalVersion = {
      id: number,
      session_id: 0,
      version_number: number,
      label: '',
      script_content: script,
      validation_result: currentValidation,
      messages_snapshot: messageSnapshot,
      notes: '',
      created_at: new Date().toISOString(),
    };
    setVersions((current) => [...current, version]);
    setReferenceId(number);
    setTarget(String(number));
    setScriptStatus('saved');
    setNotice({ kind: 'saved', version: number });
  }, [currentValidation, messageSnapshot, script, versions.length]);
  const confirm = useCallback(() => {
    setBusy(true);
    timer.current = setTimeout(() => {
      if (dialog === 'restore') {
        const version = versions.find(({ id }) => String(id) === target);
        if (version) {
          setScript(version.script_content);
          setValidation(version.validation_result);
          setValidatedScript(version.validation_result ? version.script_content : null);
          setMessages(version.messages_snapshot.map((message, index) => ({ ...message, id: `restored-${version.id}-${index}` })));
          setReferenceId(version.id);
          setScriptStatus('restored');
          setNotice({ kind: 'restored', version: version.version_number });
        }
      } else {
        setValidation(null);
        setValidatedScript(null);
        if (dialog === 'generate') {
          setScript(exampleScript);
          setScriptStatus('draft');
          setNotice({ kind: 'generated' });
        }
        if (dialog === 'replan') {
          setScript('');
          setMessages([]);
          setChatError('');
          setReferenceId(null);
          setScriptStatus('draft');
          setStep(2);
          setNotice({ kind: 'replanned' });
        }
      }
      resetSubmission();
      setBusy(false);
      setDialog(null);
    }, 500);
  }, [dialog, resetSubmission, target, versions]);
  const validate = useCallback(() => {
    setValidating(true);
    resetSubmission();
    timer.current = setTimeout(() => {
      setValidation(validationFixtures[validationScenario]);
      setValidatedScript(script);
      setValidating(false);
    }, 650);
  }, [resetSubmission, script, validationScenario]);
  const submit = useCallback(() => {
    if (submission === 'sent') return;
    setSubmission('sending');
    timer.current = setTimeout(() => setSubmission(submissionFail ? 'error' : 'sent'), 800);
  }, [submission, submissionFail]);
  const sendPlanningMessage = useCallback(async (): Promise<ChatMessage> => {
    setChatError('');
    return getPlanningMessageFixture(chatFail);
  }, [chatFail]);

  const stepNavigation = project.createNavigation({
    step: 'data_engineering',
    items: DATA_ENGINEERING_STEPS,
    activeIndex: step,
    getDraft: () => ({}),
    onSelect: setStep,
    previousStep: 'review',
    nextStep: 'data_engineering',
  });
  const navigation = {
    ...stepNavigation,
    panelId,
    activeStep: step,
    onStepChange: (index: number) => { if (!locked) void stepNavigation.onSelectStep(index); },
    goToStep: (index: number) => { if (!locked) void stepNavigation.onSelectStep(index); },
    onBack: () => { if (!locked) stepNavigation.onBack(); },
    onNext: async () => {
      if (locked) return;
      if (step === 5) submit();
      else {
        await stepNavigation.onSelectStep(step + 1);
        if (step === 3) validate();
      }
    },
  };

  const props = {
    datasets,
    datasetName: datasets.find(({ id }) => id === dataset)?.name,
    tables: schemas[dataset] ?? [],
    dataset,
    catalog,
    setCatalog,
    selectDataset,
    attributes,
    setAttributes,
    messages,
    setMessages,
    chatFail,
    setChatFail,
    chatError,
    setChatError,
    sendPlanningMessage,
    script,
    changeScript,
    validation,
    stale,
    currentValidation,
    validationScenario,
    setValidationScenario,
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
    setDialog,
    busy,
    locked,
    notice,
    setNotice,
    submission,
    submissionFail,
    setSubmissionFail,
    saveVersion,
    openRestore,
    confirm,
    validate,
    submit,
    formatVersionDate,
    onRetryCatalog: () => setCatalog('ready'),
    onGenerate: () => setDialog('generate'),
    onReplan: () => setDialog('replan'),
    onReviewScript: () => navigation.goToStep(3),
    onCloseDialog: () => { if (!busy) setDialog(null); },
    onCloseNotice: () => setNotice(null),
  };
  return { props, navigation } satisfies ProjectStageResult<typeof props, typeof navigation>;
}

export type ProjectDataEngineeringController = ReturnType<typeof useProjectDataEngineering>;
