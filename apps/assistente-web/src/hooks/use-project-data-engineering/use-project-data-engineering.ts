import { useCallback, useEffect, useId, useRef, useState } from 'react';
import type { ChatMessage } from '@niar/ui';
import { exampleScript, formatVersionDate, validationFixtures, type CatalogState, type LocalVersion, type ScriptValidationResult } from '../../components/DataEngineering/fixtures';
import type { SubmissionStatus } from '../../components/DataEngineering/ProjectSubmission.types';
import { DATA_ENGINEERING_STEPS } from './use-project-data-engineering.steps';
import type { ProjectStageResult } from '../use-project/use-project.types';

export type DataEngineeringDialog = 'generate' | 'replan' | 'restore' | null;

export type ProjectDataEngineeringOptions = {
  initialCatalog?: CatalogState;
  initialChatFail?: boolean;
  initialValidationScenario?: 'success' | 'failure';
  initialSubmissionFail?: boolean;
};

export function useProjectDataEngineering(options: ProjectDataEngineeringOptions = {}) {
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
  const [notice, setNotice] = useState('');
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
  const locked = busy || validating || submission === 'sending';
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
      label: number === 1 ? 'Planejamento inicial' : 'Ajustes da engenharia',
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
    setNotice(`Versão ${number} salva localmente.`);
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
          setNotice(`Versão ${version.version_number} restaurada. Histórico preservado.`);
        }
      } else {
        setValidation(null);
        setValidatedScript(null);
        if (dialog === 'generate') {
          setScript(exampleScript);
          setScriptStatus('draft');
          setNotice('Script de exemplo gerado localmente.');
        }
        if (dialog === 'replan') {
          setScript('');
          setMessages([]);
          setChatError('');
          setReferenceId(null);
          setScriptStatus('draft');
          setStep(2);
          setNotice('Planejamento reiniciado. Conjunto e histórico preservados.');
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
    await new Promise((resolve) => setTimeout(resolve, 650));
    if (chatFail) throw new Error('Falha simulada no planejamento. Tente enviar novamente.');
    return {
      id: `demo-${Date.now()}`,
      role: 'assistant',
      content: 'Exemplo de planejamento: podemos unir patients e encounters por patient_id, selecionar os diagnósticos e revisar os registros duplicados. Você quer manter uma linha por paciente ou uma linha por atendimento?',
    };
  }, [chatFail]);

  const props = {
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
  };
  const navigation = {
      steps: DATA_ENGINEERING_STEPS,
      panelId,
      activeStep: step,
      onStepChange: setStep,
      goToStep: setStep,
      goBack: () => setStep((current) => Math.max(0, current - 1)),
  };
  return { props, navigation } satisfies ProjectStageResult<typeof props, typeof navigation>;
}

export type ProjectDataEngineeringController = ReturnType<typeof useProjectDataEngineering>;
