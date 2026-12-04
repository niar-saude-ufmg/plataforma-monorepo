import { Children, isValidElement, useId, type ReactNode } from 'react';
import type { ProjectSection } from '@niar/contracts';
import { Card, Checkbox, Input, Textarea } from '@niar/ui';
import { ProjectSectionActions } from '../ProjectSectionActions/ProjectSectionActions';
import '../ProjectTemplateForm.scss';

export type ProjectSectionItemProps = {
  sectionNumber: number;
  value: ProjectSection;
  onChange: (value: ProjectSection) => void;
  children: ReactNode;
  disabled?: boolean;
  errors?: Partial<Record<'key' | 'label' | 'prompt', string>>;
};

/** Campos fixos da seção; orientações e ações são compostas por children. */
export function ProjectSectionItem({ sectionNumber, value, onChange, children, disabled = false, errors = {} }: ProjectSectionItemProps) {
  const id = useId();
  const items = Children.toArray(children);
  const isActions = (child: ReactNode) => isValidElement(child) && child.type === ProjectSectionActions;
  return <Card component="section" variant="outlined" className="project-section-editor" aria-label={`Seção ${sectionNumber}`}>
    <div className="project-section-editor__content">
      <h3 className="project-template-subtitle">Seção {sectionNumber}</h3>
      <div className="project-section-fields">
        <Input id={`${id}-key`} label="Chave da seção" fullWidth value={value.key} disabled={disabled}
          error={Boolean(errors.key)} helperText={errors.key} onChange={(event) => onChange({ ...value, key: event.target.value })} />
        <Input id={`${id}-label`} label="Título da seção" fullWidth value={value.label} disabled={disabled}
          error={Boolean(errors.label)} helperText={errors.label} onChange={(event) => onChange({ ...value, label: event.target.value })} />
      </div>
      <Checkbox label="Seção obrigatória" checked={value.required} disabled={disabled}
        onChange={(_, checked) => onChange({ ...value, required: checked })} />
      {items.filter((child) => !isActions(child))}
      <Textarea id={`${id}-prompt`} label="Prompt específico · opcional" fullWidth value={value.prompt ?? ''} disabled={disabled}
        error={Boolean(errors.prompt)} helperText={errors.prompt} onChange={(event) => onChange({ ...value, prompt: event.target.value })} />
    </div>
    {items.filter(isActions)}
  </Card>;
}
