import { Button, Icon, niar } from '@niar/ui';
import '../ProjectTemplateForm.scss';

export type ProjectSectionActionsProps = {
  position: number;
  count: number;
  onAdd: () => void;
  onRemove: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  disabled?: boolean;
};

/** Emite eventos; o controlador move o objeto inteiro mantendo sua identidade local. */
export function ProjectSectionActions({ position, count, onAdd, onRemove, onMoveUp, onMoveDown, disabled = false }: ProjectSectionActionsProps) {
  const multiple = count > 1;
  const sectionNumber = position + 1;
  return <div className={`project-section-actions${multiple ? '' : ' project-section-actions--single'}`}>
    {multiple && <div className="project-section-actions__group">
      <Button type="button" variant="contained" color="primary" className="project-template-icon-button"
        aria-label={`Mover seção ${sectionNumber} para cima`} disabled={disabled || position === 0} onClick={onMoveUp}>
        <Icon name="expandLess" sx={{ fontSize: niar.spacing.xl, color: 'inherit' }} />
      </Button>
      <Button type="button" variant="contained" color="primary" className="project-template-icon-button"
        aria-label={`Mover seção ${sectionNumber} para baixo`} disabled={disabled || position === count - 1} onClick={onMoveDown}>
        <Icon name="expandLess" sx={{ fontSize: niar.spacing.xl, color: 'inherit', transform: 'rotate(180deg)' }} />
      </Button>
    </div>}
    <div className="project-section-actions__group">
      {multiple && <Button type="button" variant="contained" color="primary" className="project-template-icon-button"
        aria-label={`Remover seção ${sectionNumber}`} disabled={disabled} onClick={onRemove}>
        <Icon name="delete" sx={{ fontSize: niar.spacing.xl, color: 'inherit' }} />
      </Button>}
      <Button type="button" variant="contained" color="primary" className="project-template-icon-button"
        aria-label={`Adicionar seção abaixo da seção ${sectionNumber}`} disabled={disabled} onClick={onAdd}>
        <Icon name="add" sx={{ fontSize: niar.spacing.xl, color: 'inherit' }} />
      </Button>
    </div>
  </div>;
}
