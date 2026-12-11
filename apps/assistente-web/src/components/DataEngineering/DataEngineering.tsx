import { Button, Card, Select, Snackbar, Stepper } from '@niar/ui';
import { ConfirmationDialog } from '@niar/shared';
import { AssistantStepLayout } from '../../layouts/AssistantStepLayout/AssistantStepLayout';
import { StepNavigation } from '../StepNavigation';
import type { DataEngineeringProps } from './DataEngineering.types';
import { DatasetSelection } from './DatasetSelection';
import { DatasetExploration } from './DatasetExploration';
import { DataPlanning } from './DataPlanning';
import { ScriptEditor } from './ScriptEditor';
import { ScriptValidation } from './ScriptValidation';
import { ProjectSubmission } from './ProjectSubmission';
import './DataEngineering.scss';

export function DataEngineering({ props, navigation, includeForm = false, projectTitle = '', onBack, onExit, onTrack, texts }: DataEngineeringProps) {
  const {
    dataset, catalog, setCatalog, selectDataset,
    attributes, setAttributes, messages, setMessages, chatError, setChatError,
    sendPlanningMessage, script, changeScript, validation, stale, currentValidation,
    validating, versions, reference, changed, restorable, target, setTarget,
    restoreTarget, scriptStatus, dialog, setDialog, busy, locked, notice, setNotice, submission,
    saveVersion, openRestore, confirm, validate, submit, formatVersionDate,
  } = props;
  const { steps, panelId, activeStep, onStepChange, goToStep } = navigation;
  const step = activeStep;
  const setStep = goToStep;

  return <div className="data-engineering">
    <AssistantStepLayout>
      <AssistantStepLayout.Navigation aria-label={texts.navigationAriaLabel}>
        <p className="data-engineering__navigation-title">{texts.navigationTitle}</p>
        <Stepper variant="clickable" orientation="vertical" activeStep={step} steps={steps.map((label) => ({ label, controls: panelId, disabled: locked }))} onStepChange={onStepChange} />
      </AssistantStepLayout.Navigation>
      <AssistantStepLayout.Content id={panelId} role="region" aria-label={steps[step]} tabIndex={-1} aria-busy={locked}>
        <Card variant="outlined" className="data-engineering__card" sx={{ '& > .MuiCardContent-root': { padding: { xs: 'var(--niar-spacing-md)', sm: 'var(--niar-spacing-2xl)' } } }}>
          {step === 0 && <DatasetSelection selected={dataset} state={catalog} onRetry={() => setCatalog('ready')} onSelect={selectDataset} texts={texts.selection} />}
          {step === 1 && <DatasetExploration dataset={dataset} selected={attributes} onChange={setAttributes} texts={texts.exploration} />}
          {step === 2 && <DataPlanning dataset={dataset} messages={messages} onMessagesChange={setMessages} error={chatError} onError={setChatError} onSend={sendPlanningMessage} texts={texts.planning} />}
          {step === 3 && <ScriptEditor script={script} onChange={changeScript} status={scriptStatus} versions={versions} reference={reference} changed={changed} canRestore={restorable.length > 0}
            onGenerate={() => setDialog('generate')} onSave={saveVersion} onReplan={() => setDialog('replan')} onRestore={openRestore} texts={texts.script} />}
          {step === 4 && <ScriptValidation result={validation} stale={stale} busy={validating} onValidate={validate} texts={texts.validation} />}
          {step === 5 && <ProjectSubmission includeForm={includeForm} projectTitle={projectTitle} validated={currentValidation?.valid === true} status={submission} onReview={() => setStep(3)} texts={texts.submission} />}
        </Card>
      </AssistantStepLayout.Content>
      <AssistantStepLayout.Actions>
        {step === 5 && submission === 'sent' ? <div className="data-engineering__actions">
          <Button variant="outlined" onClick={onExit}>{texts.submission.exit}</Button>
          <Button variant="contained" onClick={onTrack}>{texts.submission.track}</Button>
        </div> : <StepNavigation disabled={locked} onBack={() => step === 0 ? onBack?.() : setStep(step - 1)}
          backLabel={step === 4 ? texts.navigation.backToScript : texts.navigation.back} onNext={() => {
            if (step === 5) submit();
            else { setStep(step + 1); if (step === 3) validate(); }
          }}
          nextLabel={step === 5 ? submission === 'sending' ? texts.navigation.sending : submission === 'error' ? texts.navigation.retry : texts.navigation.submit : step === 4 ? texts.navigation.goToSubmission : step === 3 ? texts.navigation.validate : texts.navigation.continue}
          onExit={step === 5 ? onExit : undefined} onSaveAndExit={step !== 5 ? onExit : undefined} />}
      </AssistantStepLayout.Actions>
    </AssistantStepLayout>
    <ConfirmationDialog open={dialog !== null} loading={busy} title={dialog === 'generate' ? texts.dialogs.generateTitle : dialog === 'replan' ? texts.dialogs.replanTitle : texts.dialogs.restoreTitle}
      confirmLabel={dialog === 'generate' ? texts.dialogs.generateConfirm : dialog === 'replan' ? texts.dialogs.replanConfirm : texts.dialogs.restoreConfirm} onClose={() => setDialog(null)} onConfirm={confirm}>
      <div className="data-engineering__stack">
        {dialog === 'generate' ? <>
          <p>{texts.dialogs.generateBody}</p><p>{texts.dialogs.generateHint}</p>
        </> : dialog === 'replan' ? <>
          <p>{texts.dialogs.replanBody}</p><p>{texts.dialogs.replanHint}</p>
        </> : <>
          <p>{texts.dialogs.restoreBody}</p>
          <Select label={texts.dialogs.restoreLabel} value={target} disabled={busy} onChange={(e) => setTarget(e.target.value)} options={versions.map((version) => ({
            value: String(version.id), label: `v${version.version_number} · ${version.label}`, disabled: !changed && version.id === reference?.id,
          }))} />
          {restoreTarget && <p>{texts.dialogs.savedAt(formatVersionDate(restoreTarget.created_at))}</p>}
        </>}
      </div>
    </ConfirmationDialog>
    <Snackbar open={Boolean(notice)} message={notice} severity="success" onClose={() => setNotice('')} />
  </div>;
}
