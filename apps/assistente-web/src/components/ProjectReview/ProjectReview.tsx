import { Alert, Button, Card } from '@niar/ui';
import { VerificationResults } from '../VerificationResults';
import type { ProjectReviewProps } from './ProjectReview.types';
import './ProjectReview.scss';
export type { ProjectReviewProps } from './ProjectReview.types';

export function ProjectReview({
  onReviewQuestionnaire, onReviewProject, onRunChecklist, status, results,
  progress, hasProjectContent, disabled, texts,
}: ProjectReviewProps) {
  const passed = results.filter((result) => result.status === 'passed').length;
  return <div className="project-review">
    {onReviewQuestionnaire && <Card variant="outlined">
      <div className="project-review__content">
        <h3 className="project-review__title">{texts.questionnaireTitle}</h3>
        <p className="project-review__text">{texts.questionnaireDescription}</p>
        {progress && (progress.pending.length > 0
          ? <Alert severity="warning">{texts.pending(progress.pending)}</Alert>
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
        {!hasProjectContent && <Alert severity="warning">{texts.noContent}</Alert>}
        <div className="project-review__actions">
          <Button variant="outlined" disabled={disabled} onClick={onReviewProject}>{texts.reviewProject}</Button>
          <Button variant="contained" disabled={disabled || status === 'pending'} onClick={onRunChecklist}>{texts.run}</Button>
        </div>
        {status === 'idle' && <p className="project-review__hint">{texts.idle}</p>}
        {status === 'pending' && <Alert severity="info" role="status">
          <strong>{texts.running}</strong><br />{texts.runningDescription}
        </Alert>}
        {status === 'succeeded' && <VerificationResults title={texts.resultTitle} items={results}
          description={texts.resultDescription(passed, results.length)} statusLabels={texts.statusLabels} />}
        {status === 'failed' && <Alert severity="error">
          <strong>{texts.error}</strong><br />{texts.errorDescription}
        </Alert>}
      </div>
    </Card>
  </div>;
}
