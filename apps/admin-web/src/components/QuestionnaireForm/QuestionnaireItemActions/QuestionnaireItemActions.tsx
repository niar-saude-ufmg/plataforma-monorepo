import { Button, Icon, niar } from '@niar/ui';
import '../QuestionnaireForm.scss';

export type QuestionnaireItemActionsProps = {
  onAdd: () => void;
  onRemove?: () => void;
  addLabel?: string;
  removeLabel?: string;
  disabled?: boolean;
};

export function QuestionnaireItemActions({ onAdd, onRemove, addLabel = 'Adicionar questão abaixo', removeLabel = 'Remover questão', disabled = false }: QuestionnaireItemActionsProps) {
  return <div className="questionnaire-item-actions">
    <Button type="button" variant="outlined" color="secondary" className="questionnaire-item-actions__button"
      aria-label={addLabel} disabled={disabled} onClick={onAdd}><Icon name="add" sx={{ fontSize: niar.spacing.md }} /></Button>
    {onRemove && <Button type="button" variant="outlined" color="secondary" className="questionnaire-item-actions__button"
      aria-label={removeLabel} disabled={disabled} onClick={onRemove}><Icon name="delete" sx={{ fontSize: niar.spacing.md }} /></Button>}
  </div>;
}
