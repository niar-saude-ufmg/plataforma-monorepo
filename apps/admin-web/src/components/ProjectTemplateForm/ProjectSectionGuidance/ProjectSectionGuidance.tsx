import { useId } from 'react';
import { Button, Card, Icon, Input, niar } from '@niar/ui';
import '../ProjectTemplateForm.scss';

/** Identidade de edição; value é a string de guidance enviada no contrato. */
export type ProjectSectionGuidanceRow = { editorId: string; value: string; error?: string };
export type ProjectSectionGuidanceProps = {
  rows: readonly ProjectSectionGuidanceRow[];
  onChange: (editorId: string, value: string) => void;
  onAdd: (afterEditorId?: string) => void;
  onRemove: (editorId: string) => void;
  disabled?: boolean;
};

export function ProjectSectionGuidance({ rows, onChange, onAdd, onRemove, disabled = false }: ProjectSectionGuidanceProps) {
  const id = useId();
  return <Card variant="outlined" className="project-guidance-editor">
    <p className="project-guidance-editor__description">Orientações para o preenchimento da seção</p>
    {rows.map(({ editorId, value, error }, index) => <div className="project-guidance-editor__row" key={editorId} role="group" aria-label={`Orientação ${index + 1}`}>
      <Input id={`${id}-${editorId}`} label="Orientação" value={value} fullWidth disabled={disabled}
        error={Boolean(error)} helperText={error} onChange={(event) => onChange(editorId, event.target.value)} />
      <div className="project-guidance-editor__actions">
        <Button type="button" variant="outlined" color="secondary" className="project-template-icon-button"
          aria-label={`Adicionar orientação após ${index + 1}`} disabled={disabled} onClick={() => onAdd(editorId)}>
          <Icon name="add" sx={{ fontSize: niar.spacing.md }} />
        </Button>
        {rows.length > 1 && <Button type="button" variant="outlined" color="secondary" className="project-template-icon-button"
          aria-label={`Remover orientação ${index + 1}`} disabled={disabled} onClick={() => onRemove(editorId)}>
          <Icon name="delete" sx={{ fontSize: niar.spacing.md }} />
        </Button>}
      </div>
    </div>)}
    {rows.length === 0 && <Button type="button" variant="outlined" color="secondary" className="project-template-icon-button"
      aria-label="Adicionar orientação" disabled={disabled} onClick={() => onAdd()}><Icon name="add" sx={{ fontSize: niar.spacing.md }} /></Button>}
  </Card>;
}
