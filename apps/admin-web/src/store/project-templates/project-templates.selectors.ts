import type { ProjectTemplatesState } from './project-templates.slice';
export type ProjectTemplatesRootState = { projectTemplates: ProjectTemplatesState };
export const selectProjectTemplatesList = (state: ProjectTemplatesRootState) => state.projectTemplates.list;
export const selectProjectTemplatesSelected = (state: ProjectTemplatesRootState) => state.projectTemplates.selected;
export const selectProjectTemplatesMutation = (state: ProjectTemplatesRootState) => state.projectTemplates.mutation;
export const selectProjectTemplatesDetail = (state: ProjectTemplatesRootState) => state.projectTemplates.detail;
