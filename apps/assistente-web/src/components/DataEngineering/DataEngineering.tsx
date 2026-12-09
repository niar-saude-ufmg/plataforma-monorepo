import { useEffect, useId, useRef, useState } from 'react';
import { Button, Card, Select, Snackbar, Stepper, type ChatMessage } from '@niar/ui';
import { ConfirmationDialog } from '@niar/shared';
import { AssistantStepLayout } from '../../layouts/AssistantStepLayout/AssistantStepLayout';
import { StepNavigation } from '../StepNavigation';
import { DatasetSelection, type CatalogState } from './DatasetSelection';
import { DatasetExploration } from './DatasetExploration';
import { DataPlanning } from './DataPlanning';
import { ScriptEditor } from './ScriptEditor';
import { ScriptValidation } from './ScriptValidation';
import { ProjectSubmission, type SubmissionStatus } from './ProjectSubmission';
import { exampleScript, formatVersionDate, validationFixtures, type LocalVersion, type ScriptValidationResult } from './fixtures';
import './DataEngineering.scss';

const steps = ['Selecionar conjunto', 'Explorar dados', 'Planejamento', 'Script', 'Validação', 'Submissão'];
type Props = { includeForm?: boolean; projectTitle?: string; onBack?: () => void; onExit?: () => void; onTrack?: () => void };
export function DataEngineering({ includeForm = false, projectTitle = '', onBack, onExit, onTrack }: Props) {
  const panelId = useId();
  const [step, setStep] = useState(0);
  const previousStep = useRef(step);
  useEffect(() => {
    if (previousStep.current === step) return;
    previousStep.current = step;
    const panel = document.getElementById(panelId);
    panel?.focus({ preventScroll: true });
    panel?.scrollIntoView?.({ block: 'start' });
  }, [step, panelId]);
  const [dataset, setDataset] = useState('');
  const [catalog, setCatalog] = useState<CatalogState>('ready');
  const [attributes, setAttributes] = useState<string[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatFail, setChatFail] = useState(false);
  const [chatError, setChatError] = useState('');
  const [script, setScript] = useState('');
  const [validation, setValidation] = useState<ScriptValidationResult | null>(null);
  const [validatedScript, setValidatedScript] = useState<string | null>(null);
  const [validationScenario, setValidationScenario] = useState<'success' | 'failure'>('success');
  const [validating, setValidating] = useState(false);
  const [versions, setVersions] = useState<LocalVersion[]>([]);
  const [referenceId, setReferenceId] = useState<number | null>(null);
  const [target, setTarget] = useState('');
  const [scriptStatus, setScriptStatus] = useState<'draft' | 'saved' | 'restored'>('draft');
  const [dialog, setDialog] = useState<'generate' | 'replan' | 'restore' | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [submission, setSubmission] = useState<SubmissionStatus>('idle');
  const [submissionFail, setSubmissionFail] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => () => clearTimeout(timer.current), []);
  const reference = versions.find(({ id }) => id === referenceId);
  const locked = busy || validating || submission === 'sending';
  const stale = validation !== null && validatedScript !== script;
  const currentValidation = validatedScript === script ? validation : null;
  const messageSnapshot = messages.map(({ role, content }) => ({ role, content }));
  const matchesDraft = (version: LocalVersion) => version.script_content === script
    && JSON.stringify(version.validation_result) === JSON.stringify(currentValidation)
    && JSON.stringify(version.messages_snapshot) === JSON.stringify(messageSnapshot);
  const changed = reference ? !matchesDraft(reference) : Boolean(script || currentValidation || messages.length);
  const restorable = versions.filter((version) => !matchesDraft(version));
  const restoreTarget = versions.find(({ id }) => String(id) === target);
  const openRestore = () => { setTarget(String(restorable[0]?.id ?? '')); setDialog('restore'); };
  const resetSubmission = () => setSubmission('idle');
  const changeScript = (value: string) => { setScript(value); resetSubmission(); };
  const saveVersion = () => {
    const number = versions.length + 1;
    const version: LocalVersion = {
      id: number, session_id: 0, version_number: number, label: number === 1 ? 'Planejamento inicial' : 'Ajustes da engenharia',
      script_content: script, validation_result: currentValidation,
      messages_snapshot: messageSnapshot, notes: '', created_at: new Date().toISOString(),
    };
    setVersions((current) => [...current, version]); setReferenceId(number); setTarget(String(number));
    setScriptStatus('saved'); setNotice(`Versão ${number} salva localmente.`);
  };
  const confirm = () => {
    setBusy(true);
    timer.current = setTimeout(() => {
      if (dialog === 'restore') {
        const version = versions.find(({ id }) => String(id) === target);
        if (version) {
          setScript(version.script_content); setValidation(version.validation_result); setValidatedScript(version.validation_result ? version.script_content : null);
          setMessages(version.messages_snapshot.map((message, index) => ({ ...message, id: `restored-${version.id}-${index}` })));
          setReferenceId(version.id); setScriptStatus('restored');
          setNotice(`Versão ${version.version_number} restaurada. Histórico preservado.`);
        }
      } else {
        setValidation(null); setValidatedScript(null);
        if (dialog === 'generate') { setScript(exampleScript); setScriptStatus('draft'); setNotice('Script de exemplo gerado localmente.'); }
        if (dialog === 'replan') {
          setScript(''); setMessages([]); setChatError(''); setReferenceId(null); setScriptStatus('draft'); setStep(2);
          setNotice('Planejamento reiniciado. Conjunto e histórico preservados.');
        }
      }
      resetSubmission(); setBusy(false); setDialog(null);
    }, 500);
  };
  const validate = () => {
    setValidating(true); resetSubmission();
    timer.current = setTimeout(() => { setValidation(validationFixtures[validationScenario]); setValidatedScript(script); setValidating(false); }, 650);
  };
  const submit = () => {
    if (submission === 'sent') return;
    setSubmission('sending');
    timer.current = setTimeout(() => setSubmission(submissionFail ? 'error' : 'sent'), 800);
  };
  return <div className="data-engineering">
    <AssistantStepLayout>
      <AssistantStepLayout.Navigation aria-label="Subetapas de engenharia de dados">
        <p className="data-engineering__navigation-title">Etapas da engenharia</p>
        <Stepper variant="clickable" orientation="vertical" activeStep={step} steps={steps.map((label) => ({ label, controls: panelId, disabled: locked }))} onStepChange={setStep} />
      </AssistantStepLayout.Navigation>
      <AssistantStepLayout.Content id={panelId} role="region" aria-label={steps[step]} tabIndex={-1} aria-busy={locked}>
        <Card variant="outlined" className="data-engineering__card" sx={{ '& > .MuiCardContent-root': { padding: { xs: 'var(--niar-spacing-md)', sm: 'var(--niar-spacing-2xl)' } } }}>
          {step === 0 && <DatasetSelection selected={dataset} state={catalog} onRetry={() => setCatalog('ready')} onSelect={(value) => { setDataset(value); setAttributes([]); resetSubmission(); }} />}
          {step === 1 && <DatasetExploration dataset={dataset} selected={attributes} onChange={setAttributes} />}
          {step === 2 && <DataPlanning dataset={dataset} messages={messages} onMessagesChange={setMessages} fail={chatFail} error={chatError} onError={setChatError} />}
          {step === 3 && <ScriptEditor script={script} onChange={changeScript} status={scriptStatus} versions={versions} reference={reference} changed={changed} canRestore={restorable.length > 0}
            onGenerate={() => setDialog('generate')} onSave={saveVersion} onReplan={() => setDialog('replan')} onRestore={openRestore} />}
          {step === 4 && <ScriptValidation result={validation} stale={stale} busy={validating} onValidate={validate} />}
          {step === 5 && <ProjectSubmission includeForm={includeForm} projectTitle={projectTitle} validated={currentValidation?.valid === true} status={submission} onReview={() => setStep(3)} />}
        </Card>
      </AssistantStepLayout.Content>
      <AssistantStepLayout.Actions>
        {step === 5 && submission === 'sent' ? <div className="data-engineering__actions">
          <Button variant="outlined" onClick={onExit}>Sair</Button>
          <Button variant="contained" onClick={onTrack}>Acompanhar na Plataforma</Button>
        </div> : <StepNavigation disabled={locked} onBack={() => step === 0 ? onBack?.() : setStep(step - 1)}
          backLabel={step === 4 ? 'Voltar ao script' : 'Voltar'} onNext={() => {
            if (step === 5) submit();
            else { setStep(step + 1); if (step === 3) validate(); }
          }}
          nextLabel={step === 5 ? submission === 'sending' ? 'Enviando...' : submission === 'error' ? 'Tentar novamente' : 'Enviar para avaliação' : step === 4 ? 'Ir para submissão' : step === 3 ? 'Validar script' : 'Continuar'}
          onExit={step === 5 ? onExit : undefined} onSaveAndExit={step !== 5 ? onExit : undefined} />}
      </AssistantStepLayout.Actions>
    </AssistantStepLayout>
    <p className="data-engineering__preview" role="note">Prévia local: conversa, código e versões ficam apenas nesta página. Salvar e sair encerra a prévia sem salvar no servidor. Geração, validação e envio são simulados.</p>
    <details className="data-engineering__demo" aria-label="Controles de demonstração">
      <summary>Controles de demonstração</summary>
      <div className="data-engineering__stack">
        {step === 0 && <Select label="Cenário do catálogo (demonstração)" value={catalog} onChange={(e) => setCatalog(e.target.value as CatalogState)} options={[
          { value: 'ready', label: 'Disponível' }, { value: 'loading', label: 'Carregando' }, { value: 'empty', label: 'Vazio' }, { value: 'error', label: 'Erro' },
        ]} />}
        {step === 2 && <Select label="Resposta do planejamento (demonstração)" value={chatFail ? 'error' : 'success'} onChange={(e) => setChatFail(e.target.value === 'error')} options={[{ value: 'success', label: 'Sucesso' }, { value: 'error', label: 'Erro' }]} />}
        {step === 4 && <Select label="Resultado da validação (demonstração)" value={validationScenario} disabled={locked} onChange={(e) => setValidationScenario(e.target.value as 'success' | 'failure')} options={[{ value: 'success', label: 'Sucesso' }, { value: 'failure', label: 'Falha' }]} />}
        {step === 5 && <Select label="Resultado do envio (demonstração)" value={submissionFail ? 'error' : 'success'} disabled={locked} onChange={(e) => setSubmissionFail(e.target.value === 'error')} options={[{ value: 'success', label: 'Sucesso' }, { value: 'error', label: 'Erro' }]} />}
      </div>
    </details>
    <ConfirmationDialog open={dialog !== null} loading={busy} title={dialog === 'generate' ? 'Gerar outro script?' : dialog === 'replan' ? 'Replanejar engenharia de dados?' : 'Restaurar uma versão salva?'}
      confirmLabel={dialog === 'generate' ? 'Gerar novamente' : dialog === 'replan' ? 'Replanejar' : 'Restaurar versão'} onClose={() => setDialog(null)} onConfirm={confirm}>
      <div className="data-engineering__stack">
        {dialog === 'generate' ? <>
          <p>Nesta prévia, outro script de exemplo substituirá o código em edição, sem chamadas de IA.</p>
          <p>Para guardar uma cópia do código atual, cancele e use Salvar esta versão.</p>
        </> : dialog === 'replan' ? <>
          <p>O script em edição, a validação e a conversa de planejamento serão apagados.</p>
          <p>Você voltará ao Planejamento. O conjunto, o projeto, o formulário FIAR e as versões locais já salvas serão preservados.</p>
        </> : <>
          <p>A cópia escolhida substituirá o script, a validação e a conversa do rascunho atual. As versões locais já salvas serão preservadas.</p>
          <Select label="Versão salva" value={target} disabled={busy} onChange={(e) => setTarget(e.target.value)} options={versions.map((version) => ({
            value: String(version.id), label: `v${version.version_number} · ${version.label}`, disabled: matchesDraft(version),
          }))} />
          {restoreTarget && <p>Salva em {formatVersionDate(restoreTarget.created_at)}</p>}
        </>}
      </div>
    </ConfirmationDialog>
    <Snackbar open={Boolean(notice)} message={notice} severity="success" onClose={() => setNotice('')} />
  </div>;
}
