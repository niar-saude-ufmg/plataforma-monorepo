import type { QuestionnaireGroupField, QuestionnaireItem } from '@niar/contracts';
import { ListText } from '@niar/ui';
import { QuestionnaireInformation } from '@niar/shared';
import { QuestionnaireReadonlyTable } from './QuestionnaireReadonlyTable';

export type QuestionnaireReadonlyItemProps = {
  item: QuestionnaireItem | QuestionnaireGroupField;
  nested?: boolean;
};

export function QuestionnaireReadonlyItem({ item, nested = false }: QuestionnaireReadonlyItemProps) {
  const heading = [
    'index' in item ? item.index?.replace(/\.$/, '') : undefined,
    'title' in item ? item.title : undefined,
  ].filter(Boolean).join('. ');
  return <div className="questionnaire-readonly-item">
    {heading && <h3>{heading}</h3>}
    <QuestionnaireInformation information={item.information} />
    {item.type === 'group'
      ? <div className="questionnaire-readonly-group">{item.fields.map((field) => <QuestionnaireReadonlyItem key={field.id} item={field} nested />)}</div>
      : <>
        <ListText aria-label={item.label} items={[{
          label: <span className={nested ? 'questionnaire-readonly-field-label' : 'questionnaire-readonly-text'}>{item.label}</span>,
          value: 'description' in item && item.description ? <span className="questionnaire-readonly-text">{item.description}</span> : null,
        }]} />
        {item.type === 'table'
          ? <QuestionnaireReadonlyTable table={item} />
          : 'options' in item && item.options && <ListText aria-label={`Alternativas: ${item.label}`}
              items={item.options.map((option) => ({ label: <span className="questionnaire-readonly-text">• {option.value}</span>, value: null }))} />}
      </>}
  </div>;
}
