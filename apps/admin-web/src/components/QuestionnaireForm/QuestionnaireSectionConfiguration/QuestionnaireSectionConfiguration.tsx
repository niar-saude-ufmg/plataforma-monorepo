import type { QuestionnaireGroupField, QuestionnaireItem, QuestionnaireOption, QuestionnaireSection } from '@niar/contracts';
import { Alert } from '@niar/ui';
import { QuestionnaireColumnsEditor } from '../QuestionnaireColumnsEditor/QuestionnaireColumnsEditor';
import { QuestionnaireItemCard } from '../QuestionnaireItemCard/QuestionnaireItemCard';
import { QuestionnaireOptionsEditor } from '../QuestionnaireOptionsEditor/QuestionnaireOptionsEditor';
import { QuestionnaireTableReferenceEditor } from '../QuestionnaireTableReferenceEditor/QuestionnaireTableReferenceEditor';
import '../QuestionnaireForm.scss';

type Props = {
  section: QuestionnaireSection;
  onChange: (section: QuestionnaireSection) => void;
  error?: (path: string) => string | undefined;
};

type ChoiceWithOptions = { type: 'radio' | 'checkbox' | 'select'; options: QuestionnaireOption[] };
const configurableChoice = <T extends { type: string }>(item: T): item is T & ChoiceWithOptions =>
  item.type === 'radio' || item.type === 'checkbox' || item.type === 'select';

export function QuestionnaireSectionConfiguration({ section, onChange, error = () => undefined }: Props) {
  const changeItem = (index: number, item: QuestionnaireItem) => {
    const questions = [...section.questions]; questions[index] = item;
    onChange({ ...section, questions });
  };

  const cards: React.ReactNode[] = [];
  section.questions.forEach((item, itemIndex) => {
    const path = `section.questions.${itemIndex}`;
    if (item.type === 'group') {
      item.fields.forEach((field, fieldIndex) => {
        const fieldPath = `${path}.fields.${fieldIndex}`;
        const changeField = (next: QuestionnaireGroupField) => {
          const fields = [...item.fields]; fields[fieldIndex] = next;
          changeItem(itemIndex, { ...item, fields });
        };
        if (field.type === 'table') cards.push(<QuestionnaireItemCard key={fieldPath} aria-label={`Configuração de ${field.label || `tabela ${fieldIndex + 1}`}`}>
          <h3 className="questionnaire-form__subtitle">{item.title || 'Grupo'} — {field.label || `Tabela ${fieldIndex + 1}`}</h3>
          <QuestionnaireColumnsEditor tableId={field.id} rows={field.columns.map((value, index) => ({ editorId: `${fieldPath}-${index}`, value,
            errors: { id: error(`${fieldPath}.columns.${index}.id`), label: error(`${fieldPath}.columns.${index}.label`) } }))}
            idError={error(`${fieldPath}.id`)} onTableIdChange={(id) => changeField({ ...field, id })}
            onChange={(editorId, value) => { const index = Number(editorId.split('-').at(-1)); const columns = [...field.columns]; columns[index] = value; changeField({ ...field, columns }); }}
            onAdd={(editorId) => { const index = editorId ? Number(editorId.split('-').at(-1)) + 1 : field.columns.length; const columns = [...field.columns]; columns.splice(index, 0, { id: '', label: '', type: 'text' }); changeField({ ...field, columns }); }}
            onRemove={(editorId) => { const index = Number(editorId.split('-').at(-1)); changeField({ ...field, columns: field.columns.filter((_, position) => position !== index) }); }} />
        </QuestionnaireItemCard>);
        else if (configurableChoice(field)) cards.push(<QuestionnaireItemCard key={fieldPath} aria-label={`Alternativas de ${field.label || `questão ${fieldIndex + 1}`}`}>
          <h3 className="questionnaire-form__subtitle">{item.title || 'Grupo'} — {field.label || `Questão ${fieldIndex + 1}`}</h3>
          <QuestionnaireOptionsEditor questionId={field.id} rows={field.options.map((value, index) => ({ editorId: `${fieldPath}-${index}`, value,
            errors: { id: error(`${fieldPath}.options.${index}.id`), value: error(`${fieldPath}.options.${index}.value`) } }))}
            idError={error(`${fieldPath}.id`)} onQuestionIdChange={(id) => changeField({ ...field, id })}
            onChange={(editorId, value) => { const index = Number(editorId.split('-').at(-1)); const options = [...field.options]; options[index] = value; changeField({ ...field, options } as QuestionnaireGroupField); }}
            onAdd={(editorId) => { const index = editorId ? Number(editorId.split('-').at(-1)) + 1 : field.options.length; const options = [...field.options]; options.splice(index, 0, { id: '', value: '' }); changeField({ ...field, options } as QuestionnaireGroupField); }}
            onRemove={(editorId) => { const index = Number(editorId.split('-').at(-1)); changeField({ ...field, options: field.options.filter((_, position) => position !== index) } as QuestionnaireGroupField); }} />
        </QuestionnaireItemCard>);
      });
      return;
    }
    if (item.type === 'table') cards.push(<QuestionnaireItemCard key={path} aria-label={`Configuração de ${item.title || item.label || `tabela ${itemIndex + 1}`}`}>
      <h3 className="questionnaire-form__subtitle">{item.title || item.label || `Tabela ${itemIndex + 1}`}</h3>
      <QuestionnaireColumnsEditor tableId={item.id} rows={item.columns.map((value, index) => ({ editorId: `${path}-${index}`, value,
        errors: { id: error(`${path}.columns.${index}.id`), label: error(`${path}.columns.${index}.label`) } }))}
        idError={error(`${path}.id`)} onTableIdChange={(id) => changeItem(itemIndex, { ...item, id })}
        onChange={(editorId, value) => { const index = Number(editorId.split('-').at(-1)); const columns = [...item.columns]; columns[index] = value; changeItem(itemIndex, { ...item, columns }); }}
        onAdd={(editorId) => { const index = editorId ? Number(editorId.split('-').at(-1)) + 1 : item.columns.length; const columns = [...item.columns]; columns.splice(index, 0, { id: '', label: '', type: 'text' }); changeItem(itemIndex, { ...item, columns }); }}
        onRemove={(editorId) => { const index = Number(editorId.split('-').at(-1)); changeItem(itemIndex, { ...item, columns: item.columns.filter((_, position) => position !== index) }); }} />
      <QuestionnaireTableReferenceEditor value={item.reference} columns={item.columns}
        errors={{ id_column: error(`${path}.reference.id_column`), value_column: error(`${path}.reference.value_column`) }}
        onChange={(reference) => { const { reference: _reference, ...rest } = item; changeItem(itemIndex, reference ? { ...rest, reference } : rest); }} />
    </QuestionnaireItemCard>);
    else if (configurableChoice(item)) cards.push(<QuestionnaireItemCard key={path} aria-label={`Alternativas de ${item.title || item.label || `questão ${itemIndex + 1}`}`}>
      <h3 className="questionnaire-form__subtitle">{item.title || item.label || `Questão ${itemIndex + 1}`}</h3>
      <QuestionnaireOptionsEditor questionId={item.id} rows={item.options.map((value, index) => ({ editorId: `${path}-${index}`, value,
        errors: { id: error(`${path}.options.${index}.id`), value: error(`${path}.options.${index}.value`) } }))}
        idError={error(`${path}.id`)} onQuestionIdChange={(id) => changeItem(itemIndex, { ...item, id })}
        onChange={(editorId, value) => { const index = Number(editorId.split('-').at(-1)); const options = [...item.options]; options[index] = value; changeItem(itemIndex, { ...item, options } as QuestionnaireItem); }}
        onAdd={(editorId) => { const index = editorId ? Number(editorId.split('-').at(-1)) + 1 : item.options.length; const options = [...item.options]; options.splice(index, 0, { id: '', value: '' }); changeItem(itemIndex, { ...item, options } as QuestionnaireItem); }}
        onRemove={(editorId) => { const index = Number(editorId.split('-').at(-1)); changeItem(itemIndex, { ...item, options: item.options.filter((_, position) => position !== index) } as QuestionnaireItem); }} />
    </QuestionnaireItemCard>);
  });

  return <div className="questionnaire-form__stack">
    {cards.length ? cards : <Alert severity="info">As questões desta seção não precisam de configuração adicional.</Alert>}
  </div>;
}

