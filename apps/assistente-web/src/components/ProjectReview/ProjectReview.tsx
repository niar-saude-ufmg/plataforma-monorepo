import { Alert, Button, Card } from '@niar/ui';
import { ConfirmationDialog } from '@niar/shared';
import { VerificationResults } from '../VerificationResults';
import type { ProjectReviewProps } from './ProjectReview.types';
import './ProjectReview.scss';
export type { ProjectReviewProps } from './ProjectReview.types';

export function ProjectReview({
  onReviewQuestionnaire, onReviewProject, onRunChecklist, status, results,
  progress, projectProgress, hasProjectContent, disabled, error, onRetry,
  continueConfirmationOpen, onCancelContinue, onConfirmContinue, texts,
}: ProjectReviewProps) {
  const passed = results.filter((result) => result.status === 'passed').length;
  const renderPending = (items: { label: string; required: boolean }[], summary: string) => <details className="project-review__pending">
    <summary>{summary}</summary>
    <ul>
      {items.map(({ label, required }) => <li key={label}>
        {label} <strong>{required ? 'Obrigatório' : 'Opcional'}</strong>
      </li>)}
    </ul>
  </details>;
  return <div className="project-review">
    {onReviewQuestionnaire && <Card variant="outlined">
      <div className="project-review__content">
        <h3 className="project-review__title">{texts.questionnaireTitle}</h3>
        <p className="project-review__text">{texts.questionnaireDescription}</p>
        {progress && (progress.total === 0
          ? <Alert severity="info">{texts.noFields}</Alert>
          : progress.pending.length > 0
            ? <Alert severity={progress.pending.some(({ required }) => required) ? 'warning' : 'info'}>
              <strong>{texts.pending}</strong>{renderPending(progress.pending, texts.pendingSummary(
                progress.pending.length,
                progress.pending.filter(({ required }) => required).length,
              ))}
            </Alert>
            : progress.requiredTotal === 0
              ? <Alert severity="info">{texts.noRequiredFields}</Alert>
              : <Alert severity="success">{texts.complete}</Alert>)}
        <div className="project-review__actions">
          <Button variant="outlined" disabled={disabled} onClick={onReviewQuestionnaire}>{texts.reviewQuestionnaire}</Button>
        </div>
      </div>
    </Card>}
    <Card variant="outlined">
      <div className="project-review__content">
        <h3 className="project-review__title">{texts.projectTitle}</h3>
        <p className="project-review__text">{texts.projectDescription}</p>
        {projectProgress && (projectProgress.total === 0
          ? <Alert severity="info">{texts.projectNoFields}</Alert>
          : projectProgress.pending.length > 0
            ? <Alert severity={projectProgress.pending.some(({ required }) => required) ? 'warning' : 'info'}>
              <strong>{texts.projectPending}</strong>{renderPending(projectProgress.pending, texts.projectPendingSummary(
                projectProgress.pending.length,
                projectProgress.pending.filter(({ required }) => required).length,
              ))}
            </Alert>
            : projectProgress.requiredTotal === 0
              ? <Alert severity="info">{texts.projectNoRequiredFields}</Alert>
              : <Alert severity="success">{texts.projectComplete}</Alert>)}
        {!hasProjectContent && <Alert severity="warning">{texts.noContent}</Alert>}
        <div className="project-review__actions">
          <Button variant="outlined" disabled={disabled} onClick={onReviewProject}>{texts.reviewProject}</Button>
          <Button variant="contained" disabled={disabled || status === 'pending' || status === 'failed'} onClick={onRunChecklist}>{texts.run}</Button>
        </div>
        {status === 'failed' && error && <Alert
          severity="error"
          action={onRetry ? <Button color="danger" size="small" onClick={onRetry}>Tentar novamente</Button> : undefined}
        >{error}</Alert>}
        {status === 'idle' && <p className="project-review__hint">{texts.idle}</p>}
        {status === 'pending' && <Alert severity="info" role="status">
          <strong>{texts.running}</strong><br />{texts.runningDescription}
        </Alert>}
        {status === 'succeeded' && <VerificationResults title={texts.resultTitle} items={results}
          description={texts.resultDescription(passed, results.length)} statusLabels={texts.statusLabels} />}
      </div>
    </Card>
    <ConfirmationDialog
      open={continueConfirmationOpen}
      title={texts.continueConfirmationTitle}
      ariaLabel={texts.continueConfirmationTitle}
      confirmLabel={texts.continueConfirmationConfirm}
      cancelLabel={texts.continueConfirmationCancel}
      onClose={onCancelContinue}
      onConfirm={onConfirmContinue}
    >
      <p>{texts.continueConfirmationDescription}</p>
    </ConfirmationDialog>
  </div>;
}
