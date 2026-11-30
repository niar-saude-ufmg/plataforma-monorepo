import { Alert } from '@niar/ui';
import type { QuestionnaireInformation as Information } from '@niar/contracts';

export function QuestionnaireInformation({ information }: { information?: Information }) {
  if (!information) return null;
  return <Alert severity={information.severity}>
    {information.title && <span className="questionnaire-information-title">{information.title}</span>}
    <span className="questionnaire-information-content">{information.content}</span>
  </Alert>;
}
