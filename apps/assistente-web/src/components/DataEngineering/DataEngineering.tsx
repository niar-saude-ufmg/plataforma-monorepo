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

export function DataEngineering({ props, navigation, includeForm = false, projectTitle = '', onExit, onTrack, texts, stepLabels, notice, actionLabels, formatVersionDate }: DataEngineeringProps) {
  const {
    dataset, datasets, datasetName, tables, catalog, selectDataset,
    attributes, setAttributes, messages, setMessages, chatError, setChatError,
    sendPlanningMessage, script, changeScript, validation, stale, currentValidation,
    validating, versions, reference, changed, restorable, target, setTarget,
    restoreTarget, scriptStatus, dialog, busy, locked, submission,
    saveVersion, openRestore, confirm, validate,
    onRetryCatalog, onGenerate, onReplan, onReviewScript, onCloseDialog, onCloseNotice,
    submissionReview,
  } = props;
  const { panelId, activeStep, onStepChange } = navigation;
  const step = activeStep;

  return <div className="data-engineering">
    <AssistantStepLayout>
      <AssistantStepLayout.Navigation aria-label={texts.navigationAriaLabel}>
        <p className="data-engineering__navigation-title">{texts.navigationTitle}</p>
        <Stepper variant="clickable" orientation="vertical" activeStep={step} steps={stepLabels.map((label, index) => ({ label, controls: panelId, disabled: locked || (index > 0 && !dataset) }))} onStepChange={onStepChange} />
      </AssistantStepLayout.Navigation>
      <AssistantStepLayout.Content id={panelId} role="region" aria-label={stepLabels[step]} tabIndex={-1} aria-busy={locked}>
        <Card variant="outlined" className="data-engineering__card"><div className="data-engineering__card-content">
          {step === 0 && <DatasetSelection datasets={datasets} selected={dataset} state={catalog} onRetry={onRetryCatalog} onSelect={selectDataset} texts={texts.selection} />}
          {step === 1 && <DatasetExploration datasetName={datasetName} loading={props.schemaLoading} tables={tables} selected={attributes} onChange={setAttributes} texts={texts.exploration} />}
          {step === 2 && <DataPlanning datasetName={datasetName} messages={messages} onMessagesChange={setMessages} error={chatError} onError={setChatError} onSend={sendPlanningMessage} texts={texts.planning} />}
          {step === 3 && <ScriptEditor script={script} onChange={changeScript} onBlur={props.onSaveScript} generating={props.generatingScript} status={scriptStatus} versions={versions} reference={reference} changed={changed} canRestore={restorable.length > 0}
            onGenerate={onGenerate} onSave={saveVersion} onReplan={onReplan} onRestore={openRestore} formatVersionDate={formatVersionDate} texts={texts.script} />}
          {step === 4 && <ScriptValidation result={validation} stale={stale} busy={validating} onValidate={validate} texts={texts.validation} />}
          {step === 5 && <ProjectSubmission
            includeForm={includeForm}
            projectTitle={projectTitle}
            validated={currentValidation?.valid === true}
            revisionRequested={submissionReview.revisionRequested}
            projectPending={submissionReview.projectPending}
            projectRequiredPending={submissionReview.projectRequiredPending}
            questionnairePending={submissionReview.questionnairePending}
            questionnaireRequiredPending={submissionReview.questionnaireRequiredPending}
            status={submission}
            onReviewDetails={submissionReview.onReviewDetails}
            onReviewScript={onReviewScript}
            texts={texts.submission}
          />}
        </div></Card>
      </AssistantStepLayout.Content>
      <AssistantStepLayout.Actions>
        {step === 5 && submission === 'sent' ? <div className="data-engineering__actions">
          <Button variant="outlined" onClick={onExit}>{texts.submission.exit}</Button>
          <Button variant="contained" onClick={onTrack}>{texts.submission.track}</Button>
        </div> : <StepNavigation disabled={locked} onBack={navigation.onBack}
          backLabel={actionLabels.back} onNext={navigation.onNext} nextLabel={actionLabels.next}
          nextDisabled={step === 0 && !dataset}
          onExit={step === 5 ? navigation.onExit : undefined} onSaveAndExit={step !== 5 ? navigation.onExit : undefined} />}
      </AssistantStepLayout.Actions>
    </AssistantStepLayout>
    <ConfirmationDialog open={dialog !== null} loading={busy} title={dialog === 'generate' ? texts.dialogs.generateTitle : dialog === 'replan' ? texts.dialogs.replanTitle : texts.dialogs.restoreTitle}
      confirmLabel={dialog === 'generate' ? texts.dialogs.generateConfirm : dialog === 'replan' ? texts.dialogs.replanConfirm : texts.dialogs.restoreConfirm} onClose={onCloseDialog} onConfirm={confirm}>
      <div className="data-engineering__stack">
        {dialog === 'generate' ? <>
          <p>{texts.dialogs.generateBody}</p><p>{texts.dialogs.generateHint}</p>
        </> : dialog === 'replan' ? <>
          <p>{texts.dialogs.replanBody}</p><p>{texts.dialogs.replanHint}</p>
        </> : <>
          <p>{texts.dialogs.restoreBody}</p>
          <Select label={texts.dialogs.restoreLabel} value={target} disabled={busy} onChange={(e) => setTarget(e.target.value)} options={versions.map((version) => ({
            value: String(version.id), label: texts.dialogs.versionLabel(version.version_number), disabled: !changed && version.id === reference?.id,
          }))} />
          {restoreTarget && <p>{texts.dialogs.savedAt(formatVersionDate(restoreTarget.created_at))}</p>}
        </>}
      </div>
    </ConfirmationDialog>
    <Snackbar open={Boolean(notice)} message={notice} severity="success" onClose={onCloseNotice} />
  </div>;
}
