import type { ReactNode } from 'react';
import { Form } from '@niar/ui';
import './ProjectTemplateForm.scss';

export type ProjectTemplateFormProps = { title: string; children: ReactNode };

export function ProjectTemplateForm({ title, children }: ProjectTemplateFormProps) {
  return <Form title={title} description="Defina as seções do projeto e as orientações para preenchê-las." aria-level={2}>
    <div className="project-template-form">{children}</div>
  </Form>;
}
