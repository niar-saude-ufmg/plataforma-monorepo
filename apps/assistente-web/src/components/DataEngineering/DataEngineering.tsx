import { Button, Card, Select, Snackbar, Stepper } from '@niar/ui';
import { ConfirmationDialog } from '@niar/shared';
import { AssistantStepLayout } from '../../layouts/AssistantStepLayout/AssistantStepLayout';
import { StepNavigation } from '../StepNavigation';
import type { ProjectDataEngineeringController } from '../../hooks/use-project-data-engineering/use-project-data-engineering';
import { DatasetSelection } from './DatasetSelection';
import { DatasetExploration } from './DatasetExploration';
import { DataPlanning } from './DataPlanning';
import { ScriptEditor } from './ScriptEditor';
import { ScriptValidation } from './ScriptValidation';
import { ProjectSubmission } from './ProjectSubmission';
import './DataEngineering.scss';

export type DataEngineeringProps = {
  controller: ProjectDataEngineeringController;
  includeForm?: boolean;
  projectTitle?: string;
  onBack?: () => void;
  onExit?: () => void;
  onTrack?: () => void;
};

export function DataEngineering({ controller, includeForm = false, projectTitle = '', onBack, onExit, onTrack }: DataEngineeringProps) {
  const { props, navigation } = controller;
  const {
    dataset, catalog, setCatalog, selectDataset,
    attributes, setAttributes, messages, setMessages, chatFail, setChatFail, chatError, setChatError,
    sendPlanningMessage, script, changeScript, validation, stale, currentValidation, validationScenario,
    setValidationScenario, validating, versions, reference, changed, restorable, target, setTarget,
    restoreTarget, scriptStatus, dialog, setDialog, busy, locked, notice, setNotice, submission,
    submissionFail, setSubmissionFail, saveVersion, openRestore, confirm, validate, submit, formatVersionDate,
  } = props;
  const { steps, panelId, activeStep, onStepChange, goToStep } = navigation;
  const step = activeStep;
  const setStep = goToStep;

  return <div className="data-engineering">
    <AssistantStepLayout>
      <AssistantStepLayout.Navigation aria-label="Subetapas de engenharia de dados">
        <p className="data-engineering__navigation-title">Etapas da engenharia</p>
        <Stepper variant="clickable" orientation="vertical" activeStep={step} steps={steps.map((label) => ({ label, controls: panelId, disabled: locked }))} onStepChange={onStepChange} />
      </AssistantStepLayout.Navigation>
      <AssistantStepLayout.Content id={panelId} role="region" aria-label={steps[step]} tabIndex={-1} aria-busy={locked}>
        <Card variant="outlined" className="data-engineering__card" sx={{ '& > .MuiCardContent-root': { padding: { xs: 'var(--niar-spacing-md)', sm: 'var(--niar-spacing-2xl)' } } }}>
          {step === 0 && <DatasetSelection selected={dataset} state={catalog} onRetry={() => setCatalog('ready')} onSelect={selectDataset} />}
          {step === 1 && <DatasetExploration dataset={dataset} selected={attributes} onChange={setAttributes} />}
          {step === 2 && <DataPlanning dataset={dataset} messages={messages} onMessagesChange={setMessages} error={chatError} onError={setChatError} onSend={sendPlanningMessage} />}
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
        {step === 0 && <Select label="Cenário do catálogo (demonstração)" value={catalog} onChange={(e) => setCatalog(e.target.value as typeof catalog)} options={[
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
            value: String(version.id), label: `v${version.version_number} · ${version.label}`, disabled: !changed && version.id === reference?.id,
          }))} />
          {restoreTarget && <p>Salva em {formatVersionDate(restoreTarget.created_at)}</p>}
        </>}
      </div>
    </ConfirmationDialog>
    <Snackbar open={Boolean(notice)} message={notice} severity="success" onClose={() => setNotice('')} />
  </div>;
}
