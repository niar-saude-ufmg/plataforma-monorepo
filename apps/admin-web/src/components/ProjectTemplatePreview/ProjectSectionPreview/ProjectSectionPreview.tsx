import type { ProjectSection } from '@niar/contracts';
import { Card, ListText, Table } from '@niar/ui';
import '../ProjectTemplatePreview.scss';

export type ProjectSectionPreviewProps = { section: ProjectSection; sectionNumber: number };

export function ProjectSectionPreview({ section, sectionNumber }: ProjectSectionPreviewProps) {
  return <Card component="section" variant="outlined" className="project-section-preview" aria-label={`${sectionNumber}. ${section.label}`}>
    <h3>{sectionNumber}. {section.label}</h3>
    <div className="project-section-preview__details">
      <ListText items={[{ label: 'Chave da seção', value: section.key }]} />
      <ListText items={[{ label: 'Obrigatória', value: section.required ? 'Sim' : 'Não' }]} />
    </div>
    <div className="project-section-preview__guidance">
      <p>Orientações</p>
      <div className="project-section-preview__table"><Table aria-label={`Orientações da seção ${sectionNumber}`} size="small"
        rows={section.guidance.map((guidance, index) => ({ order: index + 1, guidance }))}
        labels={{ empty: 'Nenhuma orientação cadastrada' }}
        columns={[{ key: 'order', label: 'Ordem' }, { key: 'guidance', label: 'Orientação' }]} /></div>
    </div>
    {section.prompt && <ListText items={[{ label: 'Prompt específico', value: section.prompt }]} />}
  </Card>;
}
