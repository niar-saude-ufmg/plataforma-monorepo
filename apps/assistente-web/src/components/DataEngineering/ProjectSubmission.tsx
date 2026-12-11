import { Alert, Button, Icon } from '@niar/ui';
import type { ProjectSubmissionProps } from './DataEngineering.types';
export type { SubmissionStatus } from './ProjectSubmission.types';
export function ProjectSubmission({ includeForm, projectTitle, validated, status, onReview, texts }: ProjectSubmissionProps) {
  const sent = status === 'sent';
  const documents = [
    { title: texts.documents.project, description: texts.projectDocument },
    ...(includeForm ? [{ title: texts.documents.questionnaire, description: texts.questionnaireDocument }] : []),
    { title: texts.documents.engineering, description: texts.engineeringDocument(validated) },
  ];
  return <div className="data-engineering__stack" aria-busy={status === 'sending'}>
    <h2>{sent ? texts.sentTitle : texts.title}</h2>
    <p>{sent ? texts.sentDescription : texts.description}</p>
    <p className="data-engineering__subtitle">{projectTitle || texts.untitled}</p>
    <ul className="data-engineering__documents">
      {documents.map((document) => <li key={document.title}>
        <Icon name="description" aria-hidden="true" />
        <div><h3>{document.title}</h3><p>{document.description}</p></div>
      </li>)}
    </ul>
    <p>{sent ? texts.versionDescription : texts.futureVersion}</p>
    <p>{texts.validationRule}</p>
    {!sent && <div><Button variant="outlined" onClick={onReview} disabled={status === 'sending'}>{texts.review}</Button></div>}
    {status === 'idle' && <Alert severity="info">{texts.idle}<br />{texts.idleHint}</Alert>}
    {status === 'sending' && <Alert severity="info" role="status">{texts.sending}{includeForm ? ', formulário FIAR' : ''} e script na simulação. {texts.sendingHint}</Alert>}
    {status === 'error' && <Alert severity="error">{texts.error}<br />{texts.errorHint}</Alert>}
    {sent && <Alert severity="success">{texts.sent}<br />{texts.sentHint}</Alert>}
  </div>;
}
