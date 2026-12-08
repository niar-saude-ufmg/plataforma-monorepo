import type { ReactNode } from 'react';
import type { ProjectSectionTemplateResponse } from '@niar/contracts';
import { Form, ListText, StatusChip } from '@niar/ui';
import { ProjectSectionPreview } from './ProjectSectionPreview/ProjectSectionPreview';
import './ProjectTemplatePreview.scss';

export type ProjectTemplatePreviewProps = {
  template: Pick<ProjectSectionTemplateResponse, 'name' | 'template_key' | 'version' | 'is_active' | 'published_at' | 'definition_json'>;
  children?: ReactNode;
};

export function ProjectTemplatePreview({ template, children }: ProjectTemplatePreviewProps) {
  const status = template.is_active ? { label: 'Ativo', status: 'success' as const }
    : { label: template.published_at ? 'Inativo' : 'Salvo', status: 'default' as const };
  return <Form title="Visualizar template" description="Consulte a configuração e as seções desta versão do template." aria-level={2}>
    <div className="project-template-preview">
      <div className="project-template-preview__details">
        <ListText items={[{ label: 'Versão', value: String(template.version) }]} />
        <ListText items={[{ label: 'Nome do template', value: template.name }]} />
        <ListText items={[{ label: 'Chave do template', value: template.template_key }]} />
        <div className="project-template-preview__status"><span>Status</span><StatusChip {...status} size="small" /></div>
      </div>
      {template.definition_json.sections.map((section, position) => <ProjectSectionPreview key={section.key} section={section} sectionNumber={position + 1} />)}
      {children}
    </div>
  </Form>;
}
