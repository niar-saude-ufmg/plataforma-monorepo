import { API_MESSAGES } from '@niar/contracts';
import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { ResourceState, MutationState, AsyncStatus } from '../../types/resource.types';
import type {
  ProjectTemplate,
  ProjectTemplateApiError,
  ProjectTemplateListFilters,
  ProjectTemplateListPagination,
} from '../../types/project-template.types';
import {
  fetchProjectTemplates,
  fetchProjectTemplate,
  createProjectTemplate,
  updateProjectTemplate,
  publishProjectTemplate,
} from './project-templates.api';

export const DEFAULT_PROJECT_TEMPLATES_PAGE_SIZE = 5;
export type ProjectTemplatesState = ResourceState<
  ProjectTemplate,
  ProjectTemplateListFilters,
  ProjectTemplateListPagination,
  ProjectTemplateApiError,
  'create' | 'update' | 'publish'
> & {
  selected: ProjectTemplate | null;
  mutation: MutationState<ProjectTemplateApiError, 'create' | 'update' | 'publish'>;
  listRequestId: string | null;
  detail: { status: AsyncStatus; error: ProjectTemplateApiError | null; requestId: string | null };
};
export const initialProjectTemplatesState: ProjectTemplatesState = {
  list: {
    items: [],
    pagination: null,
    filters: {},
    page: 1,
    pageSize: DEFAULT_PROJECT_TEMPLATES_PAGE_SIZE,
    status: 'idle',
    error: null,
  },
  selected: null,
  mutation: { operation: null, status: 'idle', error: null },
  listRequestId: null,
  detail: { status: 'idle', error: null, requestId: null },
};
const slice = createSlice({
  name: 'projectTemplates',
  initialState: initialProjectTemplatesState,
  reducers: {
    setSelectedProjectTemplate(state, action: PayloadAction<ProjectTemplate | null>) {
      state.selected = action.payload;
      state.detail = { status: 'idle', error: null, requestId: null };
    },
    clearProjectTemplatesMutation(state) {
      state.mutation = { operation: null, status: 'idle', error: null };
    },
    clearProjectTemplatesError(state) {
      state.list.error = null;
    },
    setProjectTemplatesPage(state, action: PayloadAction<number>) {
      state.list.page = Math.max(1, action.payload);
    },
    setProjectTemplatesPageSize(state, action: PayloadAction<number>) {
      state.list.pageSize = Math.max(1, Math.min(100, action.payload));
      state.list.page = 1;
    },
    setProjectTemplatesFilters(state, action: PayloadAction<ProjectTemplateListFilters>) {
      state.list.filters = action.payload;
      state.list.page = 1;
    },
    clearProjectTemplatesState: () => initialProjectTemplatesState,
  },
  extraReducers: (builder) =>
    builder
      .addCase(fetchProjectTemplates.pending, (state, action) => {
        state.listRequestId = action.meta.requestId;
        state.list.status = 'pending';
        state.list.error = null;
        const {
          page = 1,
          pageSize = DEFAULT_PROJECT_TEMPLATES_PAGE_SIZE,
          ...filters
        } = action.meta.arg ?? {};
        state.list.page = page;
        state.list.pageSize = pageSize;
        state.list.filters = filters;
      })
      .addCase(fetchProjectTemplates.fulfilled, (state, action) => {
        if (state.listRequestId !== action.meta.requestId) return;
        state.list.status = 'succeeded';
        state.list.items = action.payload.items;
        state.list.pagination = action.payload.pagination;
        state.listRequestId = null;
      })
      .addCase(fetchProjectTemplates.rejected, (state, action) => {
        if (state.listRequestId !== action.meta.requestId) return;
        state.list.status = 'failed';
        state.listRequestId = null;
        state.list.error = action.payload ?? { message: API_MESSAGES.operationFailed };
      })

      .addCase(fetchProjectTemplate.pending, (state, action) => {
        state.selected = null;
        state.detail = { status: 'pending', error: null, requestId: action.meta.requestId };
      })
      .addCase(fetchProjectTemplate.fulfilled, (state, action) => {
        if (state.detail.requestId !== action.meta.requestId) return;
        state.selected = action.payload;
        state.detail = { status: 'succeeded', error: null, requestId: null };
      })
      .addCase(fetchProjectTemplate.rejected, (state, action) => {
        if (state.detail.requestId !== action.meta.requestId) return;
        state.detail = {
          status: 'failed',
          error: action.payload ?? { message: API_MESSAGES.operationFailed },
          requestId: null,
        };
      })
      .addCase(createProjectTemplate.pending, (state) => {
        state.mutation = { operation: 'create', status: 'pending', error: null };
      })
      .addCase(createProjectTemplate.fulfilled, (state, action) => {
        state.mutation = { operation: 'create', status: 'succeeded', error: null };
        state.selected = action.payload;
      })
      .addCase(createProjectTemplate.rejected, (state, action) => {
        state.mutation = {
          operation: 'create',
          status: 'failed',
          error: action.payload ?? { message: API_MESSAGES.operationFailed },
        };
      })
      .addCase(updateProjectTemplate.pending, (state) => {
        state.mutation = { operation: 'update', status: 'pending', error: null };
      })
      .addCase(updateProjectTemplate.fulfilled, (state, action) => {
        state.mutation = { operation: 'update', status: 'succeeded', error: null };
        state.selected = action.payload;
      })
      .addCase(updateProjectTemplate.rejected, (state, action) => {
        state.mutation = {
          operation: 'update',
          status: 'failed',
          error: action.payload ?? { message: API_MESSAGES.operationFailed },
        };
      })
      .addCase(publishProjectTemplate.pending, (state) => {
        state.mutation = { operation: 'publish', status: 'pending', error: null };
      })
      .addCase(publishProjectTemplate.fulfilled, (state, action) => {
        state.mutation = { operation: 'publish', status: 'succeeded', error: null };
        state.selected = action.payload;
      })
      .addCase(publishProjectTemplate.rejected, (state, action) => {
        state.mutation = {
          operation: 'publish',
          status: 'failed',
          error: action.payload ?? { message: API_MESSAGES.operationFailed },
        };
      }),
});
export const {
  setSelectedProjectTemplate,
  clearProjectTemplatesMutation,
  clearProjectTemplatesError,
  setProjectTemplatesPage,
  setProjectTemplatesPageSize,
  setProjectTemplatesFilters,
  clearProjectTemplatesState,
} = slice.actions;
export const projectTemplatesReducer = slice.reducer;
export default projectTemplatesReducer;
