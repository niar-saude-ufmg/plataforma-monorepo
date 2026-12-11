import type { QuestionnairesState } from './questionnaires.slice';
export type QuestionnairesRootState = { questionnaires: QuestionnairesState };
export const selectQuestionnairesList = (state: QuestionnairesRootState) => state.questionnaires.list;
export const selectQuestionnairesSelected = (state: QuestionnairesRootState) => state.questionnaires.selected;
export const selectQuestionnairesMutation = (state: QuestionnairesRootState) => state.questionnaires.mutation;
export const selectQuestionnairesDetail = (state: QuestionnairesRootState) => state.questionnaires.detail;
