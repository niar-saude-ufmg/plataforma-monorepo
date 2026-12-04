import type { CreateProjectSectionTemplateInput, UpdateProjectSectionTemplateInput } from '@niar/contracts';
import { createAsyncThunk } from '@reduxjs/toolkit';
import { listProjectTemplates, getProjectTemplate, createProjectTemplate as createRequest, updateProjectTemplate as updateRequest, publishProjectTemplate as publishRequest } from '../../services/project-templates/project-templates.service';
import type { ProjectTemplate, ProjectTemplateApiError, ProjectTemplateListParams, ProjectTemplateListResponse } from '../../types/project-template.types';
import type { ProjectTemplatesState } from './project-templates.slice';

type ThunkConfig = { rejectValue: ProjectTemplateApiError; state: { projectTemplates: ProjectTemplatesState } };
const toApiError = (error: unknown): ProjectTemplateApiError => typeof error === 'object' && error !== null && 'message' in error && typeof error.message === 'string'
  ? error as ProjectTemplateApiError : { message: 'Não foi possível concluir a operação.' };

export const fetchProjectTemplates = createAsyncThunk<ProjectTemplateListResponse, ProjectTemplateListParams | undefined, ThunkConfig>(
  'projectTemplates/fetchProjectTemplates', async (params, { rejectWithValue }) => {
    try { return await listProjectTemplates(params); } catch (error) { return rejectWithValue(toApiError(error)); }
  },
);

export const publishProjectTemplate = createAsyncThunk<ProjectTemplate, number, ThunkConfig>(
  'projectTemplates/publishProjectTemplate', async (id, { rejectWithValue, dispatch, getState }) => {
    try {
      const result = await publishRequest(id);
      const { filters, page, pageSize } = getState().projectTemplates.list;
      // A publicação pode desativar outras versões; recarregar a página inteira.
      await dispatch(fetchProjectTemplates({ ...filters, page, pageSize }));
      return result;
    } catch (error) { return rejectWithValue(toApiError(error)); }
  }, {
    condition: (_, { getState }) => getState().projectTemplates.mutation.status !== 'pending',
  },
);

export const fetchProjectTemplate = createAsyncThunk<ProjectTemplate, number, ThunkConfig>(
  'projectTemplates/fetchProjectTemplate', async (id, { rejectWithValue }) => {
    try { return await getProjectTemplate(id); } catch (error) { return rejectWithValue(toApiError(error)); }
  },
);

export const createProjectTemplate = createAsyncThunk<ProjectTemplate, CreateProjectSectionTemplateInput, ThunkConfig>(
  'projectTemplates/createProjectTemplate', async (input, { rejectWithValue, dispatch, getState }) => {
    try {
      const result = await createRequest(input);
      const { filters, page, pageSize } = getState().projectTemplates.list;
      await dispatch(fetchProjectTemplates({ ...filters, page, pageSize }));
      return result;
    } catch (error) { return rejectWithValue(toApiError(error)); }
  }, { condition: (_, { getState }) => getState().projectTemplates.mutation.status !== 'pending' },
);

export const updateProjectTemplate = createAsyncThunk<ProjectTemplate, { id: number; input: UpdateProjectSectionTemplateInput }, ThunkConfig>(
  'projectTemplates/updateProjectTemplate', async ({ id, input }, { rejectWithValue, dispatch, getState }) => {
    try {
      const result = await updateRequest(id, input);
      const { filters, page, pageSize } = getState().projectTemplates.list;
      await dispatch(fetchProjectTemplates({ ...filters, page, pageSize }));
      return result;
    } catch (error) { return rejectWithValue(toApiError(error)); }
  }, { condition: (_, { getState }) => getState().projectTemplates.mutation.status !== 'pending' },
);
