import type { QuestionnaireSection } from '@niar/contracts';
import { Card } from '@niar/ui';
import { QuestionnaireReadonlyItem } from './QuestionnaireReadonlyItem';

export type QuestionnaireReadonlySectionProps = {
  section: QuestionnaireSection;
};

export function QuestionnaireReadonlySection({ section }: QuestionnaireReadonlySectionProps) {
  return <Card component="section" variant="outlined" className="questionnaire-readonly-section" aria-label={section.title}>
    <h2>{[section.index?.replace(/\.$/, ''), section.title].filter(Boolean).join('. ')}</h2>
    {section.description && <p className="questionnaire-readonly-text">{section.description}</p>}
    {section.questions.map((item) => <QuestionnaireReadonlyItem key={item.id} item={item} />)}
  </Card>;
}
