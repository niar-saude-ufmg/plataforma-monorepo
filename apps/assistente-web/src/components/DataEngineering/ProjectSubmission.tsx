import { Alert, Button, Icon } from '@niar/ui';
import type { ProjectSubmissionProps } from './DataEngineering.types';
export type { SubmissionStatus } from './ProjectSubmission.types';
export function ProjectSubmission({ includeForm, projectTitle, validated, revisionRequested, projectPending, projectRequiredPending, questionnairePending, questionnaireRequiredPending, status, onReviewDetails, onReviewScript, texts }: ProjectSubmissionProps) {
  const sent = status === 'sent';
  const documents = [
    {
      title: texts.documents.project,
      description: texts.projectDocument,
      pending: projectPending,
      pendingSeverity: projectRequiredPending ? 'warning' as const : 'info' as const,
      pendingText: projectRequiredPending ? texts.projectPending : texts.projectOptionalPending,
      completeText: texts.projectComplete,
      actionLabel: texts.reviewDetails,
      onReview: onReviewDetails,
    },
    ...(includeForm ? [{
      title: texts.documents.questionnaire,
      description: texts.questionnaireDocument,
      pending: questionnairePending,
      pendingSeverity: questionnaireRequiredPending ? 'warning' as const : 'info' as const,
      pendingText: questionnaireRequiredPending ? texts.questionnairePending : texts.questionnaireOptionalPending,
      completeText: texts.questionnaireComplete,
      actionLabel: texts.reviewDetails,
      onReview: onReviewDetails,
    }] : []),
    {
      title: texts.documents.engineering,
      description: texts.engineeringDocument(validated),
      pending: !validated,
      pendingSeverity: 'warning' as const,
      pendingText: texts.scriptPending,
      completeText: texts.scriptComplete,
      actionLabel: texts.reviewDetails,
      onReview: onReviewScript,
    },
  ];
  return <div className="data-engineering__stack" aria-busy={status === 'sending'}>
    <h2>{sent ? texts.sentTitle : revisionRequested ? texts.revisionTitle : texts.title}</h2>
    <p>{sent ? texts.sentDescription : revisionRequested ? texts.revisionDescription : texts.description}</p>
    <p className="data-engineering__subtitle">{projectTitle || texts.untitled}</p>
    <ul className="data-engineering__documents">
      {documents.map((document) => <li key={document.title}>
        <Icon name="description" aria-hidden="true" />
        <div className="data-engineering__document-content">
          <h3>{document.title}</h3>
          <p>{document.description}</p>
          <Alert
            className="data-engineering__document-status"
            severity={document.pending ? document.pendingSeverity ?? 'warning' : 'success'}
            action={document.pending && document.onReview ? <Button variant="text" onClick={document.onReview}>{document.actionLabel}</Button> : undefined}
          >{document.pending ? document.pendingText : document.completeText}</Alert>
        </div>
      </li>)}
    </ul>
    {!sent && <p>{texts.versionDescription}</p>}
    {status === 'idle' && <p className="data-engineering__submission-hint">{texts.idle}</p>}
    {status === 'sending' && <Alert severity="info" role="status">{texts.sendingDescription(includeForm)} {texts.sendingHint}</Alert>}
    {status === 'error' && <Alert severity="error">{texts.error}<br />{texts.errorHint}</Alert>}
    {sent && <Alert severity="success">{texts.sent}<br />{texts.sentHint}</Alert>}
  </div>;
}
