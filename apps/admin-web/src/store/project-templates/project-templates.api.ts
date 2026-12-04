import { createAsyncThunk } from '@reduxjs/toolkit';
import { listProjectTemplates, publishProjectTemplate as publishRequest } from '../../services/project-templates/project-templates.service';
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
