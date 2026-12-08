import { API_MESSAGES } from '@niar/contracts';
import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { ResourceState, MutationState, AsyncStatus } from '../../types/resource.types';
import type {
  Questionnaire,
  QuestionnaireApiError,
  QuestionnaireListFilters,
  QuestionnaireListPagination,
} from '../../types/questionnaire.types';
import {
  fetchQuestionnaires,
  fetchQuestionnaire,
  createQuestionnaire,
  updateQuestionnaire,
  publishQuestionnaire,
} from './questionnaires.api';

export const DEFAULT_QUESTIONNAIRES_PAGE_SIZE = 5;
export type QuestionnairesState = ResourceState<
  Questionnaire,
  QuestionnaireListFilters,
  QuestionnaireListPagination,
  QuestionnaireApiError,
  'create' | 'update' | 'publish'
> & {
  selected: Questionnaire | null;
  mutation: MutationState<QuestionnaireApiError, 'create' | 'update' | 'publish'>;
  listRequestId: string | null;
  detail: { status: AsyncStatus; error: QuestionnaireApiError | null; requestId: string | null };
};
export const initialQuestionnairesState: QuestionnairesState = {
  list: {
    items: [],
    pagination: null,
    filters: {},
    page: 1,
    pageSize: DEFAULT_QUESTIONNAIRES_PAGE_SIZE,
    status: 'idle',
    error: null,
  },
  selected: null,
  mutation: { operation: null, status: 'idle', error: null },
  listRequestId: null,
  detail: { status: 'idle', error: null, requestId: null },
};
const slice = createSlice({
  name: 'questionnaires',
  initialState: initialQuestionnairesState,
  reducers: {
    setSelectedQuestionnaire(state, action: PayloadAction<Questionnaire | null>) {
      state.selected = action.payload;
      state.detail = { status: 'idle', error: null, requestId: null };
    },
    clearQuestionnairesMutation(state) {
      state.mutation = { operation: null, status: 'idle', error: null };
    },
    clearQuestionnairesError(state) {
      state.list.error = null;
    },
    setQuestionnairesPage(state, action: PayloadAction<number>) {
      state.list.page = Math.max(1, action.payload);
    },
    setQuestionnairesPageSize(state, action: PayloadAction<number>) {
      state.list.pageSize = Math.max(1, Math.min(100, action.payload));
      state.list.page = 1;
    },
    setQuestionnairesFilters(state, action: PayloadAction<QuestionnaireListFilters>) {
      state.list.filters = action.payload;
      state.list.page = 1;
    },
    clearQuestionnairesState: () => initialQuestionnairesState,
  },
  extraReducers: (builder) =>
    builder
      .addCase(fetchQuestionnaires.pending, (state, action) => {
        state.listRequestId = action.meta.requestId;
        state.list.status = 'pending';
        state.list.error = null;
        const {
          page = 1,
          pageSize = DEFAULT_QUESTIONNAIRES_PAGE_SIZE,
          ...filters
        } = action.meta.arg ?? {};
        state.list.page = page;
        state.list.pageSize = pageSize;
        state.list.filters = filters;
      })
      .addCase(fetchQuestionnaires.fulfilled, (state, action) => {
        if (state.listRequestId !== action.meta.requestId) return;
        state.list.status = 'succeeded';
        state.list.items = action.payload.items;
        state.list.pagination = action.payload.pagination;
        state.listRequestId = null;
      })
      .addCase(fetchQuestionnaires.rejected, (state, action) => {
        if (state.listRequestId !== action.meta.requestId) return;
        state.list.status = 'failed';
        state.listRequestId = null;
        state.list.error = action.payload ?? { message: API_MESSAGES.operationFailed };
      })

      .addCase(fetchQuestionnaire.pending, (state, action) => {
        state.selected = null;
        state.detail = { status: 'pending', error: null, requestId: action.meta.requestId };
      })
      .addCase(fetchQuestionnaire.fulfilled, (state, action) => {
        if (state.detail.requestId !== action.meta.requestId) return;
        state.selected = action.payload;
        state.detail = { status: 'succeeded', error: null, requestId: null };
      })
      .addCase(fetchQuestionnaire.rejected, (state, action) => {
        if (state.detail.requestId !== action.meta.requestId) return;
        state.detail = {
          status: 'failed',
          error: action.payload ?? { message: API_MESSAGES.operationFailed },
          requestId: null,
        };
      })
      .addCase(createQuestionnaire.pending, (state) => {
        state.mutation = { operation: 'create', status: 'pending', error: null };
      })
      .addCase(createQuestionnaire.fulfilled, (state, action) => {
        state.mutation = { operation: 'create', status: 'succeeded', error: null };
        state.selected = action.payload;
      })
      .addCase(createQuestionnaire.rejected, (state, action) => {
        state.mutation = {
          operation: 'create',
          status: 'failed',
          error: action.payload ?? { message: API_MESSAGES.operationFailed },
        };
      })
      .addCase(updateQuestionnaire.pending, (state) => {
        state.mutation = { operation: 'update', status: 'pending', error: null };
      })
      .addCase(updateQuestionnaire.fulfilled, (state, action) => {
        state.mutation = { operation: 'update', status: 'succeeded', error: null };
        state.selected = action.payload;
      })
      .addCase(updateQuestionnaire.rejected, (state, action) => {
        state.mutation = {
          operation: 'update',
          status: 'failed',
          error: action.payload ?? { message: API_MESSAGES.operationFailed },
        };
      })
      .addCase(publishQuestionnaire.pending, (state) => {
        state.mutation = { operation: 'publish', status: 'pending', error: null };
      })
      .addCase(publishQuestionnaire.fulfilled, (state, action) => {
        state.mutation = { operation: 'publish', status: 'succeeded', error: null };
        state.selected = action.payload;
      })
      .addCase(publishQuestionnaire.rejected, (state, action) => {
        state.mutation = {
          operation: 'publish',
          status: 'failed',
          error: action.payload ?? { message: API_MESSAGES.operationFailed },
        };
      }),
});
export const {
  setSelectedQuestionnaire,
  clearQuestionnairesMutation,
  clearQuestionnairesError,
  setQuestionnairesPage,
  setQuestionnairesPageSize,
  setQuestionnairesFilters,
  clearQuestionnairesState,
} = slice.actions;
export const questionnairesReducer = slice.reducer;
export default questionnairesReducer;
