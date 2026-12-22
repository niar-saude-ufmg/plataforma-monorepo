import type {
  QuestionnaireGroup,
  QuestionnaireGroupField,
  QuestionnaireItem,
  QuestionnaireQuestion,
  QuestionnaireQuestionType,
  QuestionnaireSection,
  QuestionnaireTable,
} from '@niar/contracts';
import { Checkbox, Input, Textarea } from '@niar/ui';
import { emptyQuestionnaireItem } from '../../../hooks/forms/use-questionnaire-form/use-questionnaire-form';
import { QuestionnaireGroupEditor } from '../QuestionnaireGroupEditor/QuestionnaireGroupEditor';
import { QuestionnaireGroupFieldEditor } from '../QuestionnaireGroupFieldEditor/QuestionnaireGroupFieldEditor';
import { QuestionnaireInformationEditor } from '../QuestionnaireInformationEditor/QuestionnaireInformationEditor';
import { QuestionnaireItemActions } from '../QuestionnaireItemActions/QuestionnaireItemActions';
import { QuestionnaireItemCard } from '../QuestionnaireItemCard/QuestionnaireItemCard';
import { QuestionnaireItemHeader, type QuestionnaireItemKind } from '../QuestionnaireItemHeader/QuestionnaireItemHeader';
import { QuestionnaireQuestionFields } from '../QuestionnaireQuestionFields/QuestionnaireQuestionFields';
import { QuestionnaireTableFields } from '../QuestionnaireTableFields/QuestionnaireTableFields';
import '../QuestionnaireForm.scss';

type Props = {
  section: QuestionnaireSection;
  onChange: (section: QuestionnaireSection) => void;
  error?: (path: string) => string | undefined;
};

const choice = (type: string) => type === 'radio' || type === 'checkbox' || type === 'select';
const defaultOptions = () => [{ id: '', value: '' }, { id: '', value: '' }];

function changeQuestionType(question: QuestionnaireQuestion, type: QuestionnaireQuestionType): QuestionnaireQuestion {
  if (choice(type)) return { ...question, type, options: choice(question.type) ? question.options : defaultOptions() } as QuestionnaireQuestion;
  const { options: _options, ...rest } = question as QuestionnaireQuestion & { options?: unknown };
  return { ...rest, type } as QuestionnaireQuestion;
}

function changeGroupFieldType(field: Exclude<QuestionnaireGroupField, { type: 'table' }>, type: QuestionnaireQuestionType): Exclude<QuestionnaireGroupField, { type: 'table' }> {
  if (choice(type)) return { ...field, type, options: choice(field.type) && 'options' in field ? field.options : defaultOptions() } as Exclude<QuestionnaireGroupField, { type: 'table' }>;
  const { options: _options, ...rest } = field as Exclude<QuestionnaireGroupField, { type: 'table' }> & { options?: unknown };
  return { ...rest, type } as Exclude<QuestionnaireGroupField, { type: 'table' }>;
}

const itemKind = (item: QuestionnaireItem): QuestionnaireItemKind => item.type === 'group' ? 'group' : item.type === 'table' ? 'table' : 'simple';

function convertItem(item: QuestionnaireItem, kind: QuestionnaireItemKind): QuestionnaireItem {
  const next = emptyQuestionnaireItem(kind);
  return { ...next, ...(item.index ? { index: item.index } : {}), ...(item.title ? { title: item.title } : {}) } as QuestionnaireItem;
}

const emptyGroupField = (): QuestionnaireGroupField => ({ id: '', type: 'text', label: '', required: false });
const emptyGroupTable = (): QuestionnaireGroupField => ({ id: '', type: 'table', label: '', required: false, columns: [{ id: '', label: '', type: 'text' }] });

export function QuestionnaireSectionQuestionsEditor({ section, onChange, error = () => undefined }: Props) {
  const changeItem = (index: number, item: QuestionnaireItem) => {
    const questions = [...section.questions];
    questions[index] = item;
    onChange({ ...section, questions });
  };
  const addItem = (after?: number) => {
    const questions = [...section.questions];
    questions.splice(after === undefined ? questions.length : after + 1, 0, emptyQuestionnaireItem('simple'));
    onChange({ ...section, questions });
  };
  const removeItem = (index: number) => onChange({ ...section, questions: section.questions.filter((_, position) => position !== index) });

  return <div className="questionnaire-form__stack">
    {section.questions.map((item, index) => {
      const path = `section.questions.${index}`;
      const header = <QuestionnaireItemHeader kind={itemKind(item)} index={item.index} title={item.title}
        onKindChange={(kind) => changeItem(index, convertItem(item, kind))}
        onChange={({ index: nextIndex, title }) => changeItem(index, { ...item, index: nextIndex, title } as QuestionnaireItem)} />;
      const actions = <QuestionnaireItemActions addLabel={`Adicionar questão após ${index + 1}`} removeLabel={`Remover questão ${index + 1}`}
        onAdd={() => addItem(index)} onRemove={() => removeItem(index)} />;

      if (item.type === 'group') {
        const updateField = (fieldIndex: number, field: QuestionnaireGroupField) => {
          const fields = [...item.fields]; fields[fieldIndex] = field;
          changeItem(index, { ...item, fields });
        };
        const addField = (after: number) => {
          const fields = [...item.fields]; fields.splice(after + 1, 0, emptyGroupField());
          changeItem(index, { ...item, fields });
        };
        return <QuestionnaireGroupEditor key={index} aria-label={item.title || `Grupo ${index + 1}`}>
          {header}
          <Input label="ID do grupo" value={item.id} fullWidth error={Boolean(error(`${path}.id`))} helperText={error(`${path}.id`)}
            onChange={(event) => changeItem(index, { ...item, id: event.target.value })} />
          <QuestionnaireInformationEditor value={item.information} onChange={(information) => {
            const { information: _information, ...rest } = item;
            changeItem(index, information ? { ...rest, information } : rest as QuestionnaireGroup);
          }} />
          <div className="questionnaire-form__stack">
            {item.fields.map((field, fieldIndex) => {
              const fieldPath = `${path}.fields.${fieldIndex}`;
              return <QuestionnaireGroupFieldEditor key={fieldIndex} value={field}
                errors={{ label: error(`${fieldPath}.label`), type: error(`${fieldPath}.type`) }}
                onChange={(next) => updateField(fieldIndex, next)}
                onKindChange={(kind) => updateField(fieldIndex, kind === 'table' ? emptyGroupTable() : emptyGroupField())}
                onQuestionTypeChange={(type) => {
                  if (field.type !== 'table') updateField(fieldIndex, changeGroupFieldType(field, type));
                }}>
                <Input label="ID do item" value={field.id} fullWidth error={Boolean(error(`${fieldPath}.id`))} helperText={error(`${fieldPath}.id`)}
                  onChange={(event) => updateField(fieldIndex, { ...field, id: event.target.value })} />
                {field.type === 'table' && <>
                  <QuestionnaireTableFields label={field.label} columnCount={String(field.columns.length)}
                    errors={{ label: error(`${fieldPath}.label`), columnCount: error(`${fieldPath}.columns`) }}
                    onLabelChange={(label) => updateField(fieldIndex, { ...field, label })}
                    onColumnCountChange={(raw) => {
                      const count = Number(raw);
                      if (!Number.isInteger(count) || count < 1 || count > 100) return;
                      const columns = Array.from({ length: count }, (_, position) => field.columns[position] ?? { id: '', label: '', type: 'text' as const });
                      updateField(fieldIndex, { ...field, columns });
                    }} />
                  <Checkbox label="Resposta obrigatória" checked={field.required ?? false}
                    onChange={(_, checked) => updateField(fieldIndex, { ...field, required: checked })} />
                </>}
                <QuestionnaireInformationEditor value={field.information} onChange={(information) => {
                  const { information: _information, ...rest } = field;
                  updateField(fieldIndex, information ? { ...rest, information } as QuestionnaireGroupField : rest as QuestionnaireGroupField);
                }} />
                <QuestionnaireItemActions addLabel={`Adicionar item após ${fieldIndex + 1}`} removeLabel={`Remover item ${fieldIndex + 1}`}
                  onAdd={() => addField(fieldIndex)} onRemove={item.fields.length > 1 ? () => changeItem(index, { ...item, fields: item.fields.filter((_, position) => position !== fieldIndex) }) : undefined} />
              </QuestionnaireGroupFieldEditor>;
            })}
          </div>
          {actions}
        </QuestionnaireGroupEditor>;
      }

      return <QuestionnaireItemCard key={index} aria-label={item.title || `Questão ${index + 1}`}>
        {header}
        <Input label={item.type === 'table' ? 'ID da tabela' : 'ID da questão'} value={item.id} fullWidth
          error={Boolean(error(`${path}.id`))} helperText={error(`${path}.id`)}
          onChange={(event) => changeItem(index, { ...item, id: event.target.value } as QuestionnaireItem)} />
        {item.type === 'table' ? <>
          <QuestionnaireTableFields label={item.label} columnCount={String(item.columns.length)}
            errors={{ label: error(`${path}.label`), columnCount: error(`${path}.columns`) }}
            onLabelChange={(label) => changeItem(index, { ...item, label })}
            onColumnCountChange={(raw) => {
              const count = Number(raw);
              if (!Number.isInteger(count) || count < 1 || count > 100) return;
              const columns = Array.from({ length: count }, (_, position) => item.columns[position] ?? { id: '', label: '', type: 'text' as const });
              changeItem(index, { ...item, columns });
            }} />
          <Checkbox label="Resposta obrigatória" checked={item.required ?? false}
            onChange={(_, checked) => changeItem(index, { ...item, required: checked })} />
        </> : <>
          <QuestionnaireQuestionFields value={item}
            errors={{ label: error(`${path}.label`), type: error(`${path}.type`) }}
            onChange={(next) => changeItem(index, next)} onTypeChange={(type) => changeItem(index, changeQuestionType(item, type))} />
          <Textarea label="Descrição · opcional" value={item.description ?? ''} fullWidth minRows={2}
            onChange={(event) => changeItem(index, { ...item, description: event.target.value })} />
        </>}
        <QuestionnaireInformationEditor value={item.information} onChange={(information) => {
          const { information: _information, ...rest } = item;
          changeItem(index, information ? { ...rest, information } as QuestionnaireItem : rest as QuestionnaireItem);
        }} />
        {actions}
      </QuestionnaireItemCard>;
    })}
    {section.questions.length === 0 && <>
      {error('section.questions') && <p className="questionnaire-form__error" role="alert">{error('section.questions')}</p>}
      <QuestionnaireItemActions addLabel="Adicionar primeira questão" onAdd={() => addItem()} />
    </>}
  </div>;
}

