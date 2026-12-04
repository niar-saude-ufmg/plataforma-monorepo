import type { ProjectTemplate, ProjectTemplateListResponse } from '../types/project-template.types';
export const buildProjectTemplate = (input: Partial<ProjectTemplate> = {}): ProjectTemplate => ({
  id: 1, templateKey: 'projeto', name: 'Template publicado', version: 1, isActive: true,
  publishedAt: '2026-12-01T10:00:00Z', createdAt: '2026-12-01T10:00:00Z', updatedAt: '2026-12-02T10:00:00Z',
  definitionJson: { schema_version: 1, sections: [] }, ...input,
});
export const projectTemplateList = (items = [buildProjectTemplate()], page = 1, totalItems = items.length): ProjectTemplateListResponse => ({
  items, pagination: { page, pageSize: 5, totalItems, totalPages: Math.ceil(totalItems / 5) },
});
