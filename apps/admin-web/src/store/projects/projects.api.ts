import { toApiError } from '../../services/api/api.service';
import { createAsyncThunk } from '@reduxjs/toolkit';
import {
  assignProjectEvaluationRequest,
  getProjectEvaluationRequest,
  evaluateProjectRequest,
  getProjectsRequest,
  getProjectRequest,
  downloadProjectDocumentRequest,
} from '../../services/projects/projects.service';
import { downloadBlob } from '../../utils/download-file';
import type {
  AssignedProjectEvaluation,
  AssignProjectEvaluationInput,
  EvaluateProjectInput,
  Project,
  ProjectListParams,
  ProjectListResponse,
} from '../../types/project.types';
import type { ApiError } from '../../types/api.types';

// * prefix seguindo padrão usado em users.api.ts
export const getProjects = createAsyncThunk<
  ProjectListResponse,
  ProjectListParams,
  { rejectValue: ApiError }
>('projects/getProjects', async (params, { rejectWithValue }) => {
  try {
    return await getProjectsRequest(params);
  } catch (error) {
    return rejectWithValue(toApiError(error));
  }
});

export const getProject = createAsyncThunk<Project, number, { rejectValue: ApiError }>(
  'projects/getProject',
  async (projectId, { rejectWithValue }) => {
    try {
      return await getProjectRequest(projectId);
    } catch (error) {
      return rejectWithValue(toApiError(error));
    }
  },
);

export const assignProjectEvaluation = createAsyncThunk<
  AssignedProjectEvaluation,
  AssignProjectEvaluationInput,
  { rejectValue: ApiError }
>('projects/assignEvaluation', async (input, { rejectWithValue }) => {
  try {
    return await assignProjectEvaluationRequest(input);
  } catch (error) {
    return rejectWithValue(toApiError(error));
  }
});

export type DownloadProjectDocumentInput = {
  projectId: number;
  documentId: number;
};

export const downloadProjectDocument = createAsyncThunk<
  { filename: string },
  DownloadProjectDocumentInput,
  { rejectValue: ApiError }
>('projects/downloadDocument', async ({ projectId, documentId }, { rejectWithValue }) => {
  try {
    const file = await downloadProjectDocumentRequest(projectId, documentId);
    downloadBlob(file);
    return { filename: file.filename };
  } catch (error) {
    return rejectWithValue(toApiError(error));
  }
});

export const getProjectEvaluation = createAsyncThunk<
  AssignedProjectEvaluation,
  number,
  { rejectValue: ApiError }
>('projects/getEvaluation', async (projectVersionId, { rejectWithValue }) => {
  try {
    return await getProjectEvaluationRequest(projectVersionId);
  } catch (error) {
    return rejectWithValue(toApiError(error));
  }
});

export const evaluateProject = createAsyncThunk<
  AssignedProjectEvaluation,
  EvaluateProjectInput,
  { rejectValue: ApiError }
>('projects/evaluate', async (input, { rejectWithValue }) => {
  try {
    return await evaluateProjectRequest(input);
  } catch (error) {
    return rejectWithValue(toApiError(error));
  }
});
