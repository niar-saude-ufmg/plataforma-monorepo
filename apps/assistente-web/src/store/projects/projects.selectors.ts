import type { RootState } from '..';
export const selectProjects = (state: RootState) => state.projects.items;
export const selectCurrentProject = (state: RootState) => state.projects.selected;
export const selectLinkedCleaning = (state: RootState) => state.projects.linkedCleaning;
export const selectProjectsLoading = (state: RootState) => state.projects.list.status === 'pending';
export const selectProjectsError = (state: RootState) => state.projects.list.error;
export const selectProjectOperations = (state: RootState) => state.projects.operations;
export const selectProjectLoadOperation = (state: RootState) => state.projects.operations.load;
export const selectProjectSaveOperation = (state: RootState) => state.projects.operations.save;
export const selectProjectImportOperation = (state: RootState) => state.projects.operations.import;
export const selectProjectChatOperation = (state: RootState) => state.projects.operations.chat;
export const selectProjectExtractOperation = (state: RootState) => state.projects.operations.extract;
export const selectProjectQualityOperation = (state: RootState) => state.projects.operations.quality;
export const selectProjectCleaningOperation = (state: RootState) => state.projects.operations.cleaning;
export const selectProjectDownloadOperation = (state: RootState) => state.projects.operations.download;
export const selectProjectSubmissionOperation = (state: RootState) => state.projects.operations.submission;

export const selectActiveProjectQuestionnaire = (state: RootState) => state.projects.activeQuestionnaire;
export const selectProjectQuestionnaireOperation = (state: RootState) => state.projects.operations.questionnaire;

export const selectProjectQuestionnaire = (state: RootState) => state.projects.questionnaire;
export const selectProjectCreateOperation = (state: RootState) => state.projects.operations.create;
