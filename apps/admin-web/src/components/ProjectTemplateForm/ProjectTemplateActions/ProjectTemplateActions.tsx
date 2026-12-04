import type { ReactNode } from 'react';
import '../ProjectTemplateForm.scss';

export type ProjectTemplateActionsProps = { children: ReactNode };

export function ProjectTemplateActions({ children }: ProjectTemplateActionsProps) {
  return <div className="project-template-actions">{children}</div>;
}
