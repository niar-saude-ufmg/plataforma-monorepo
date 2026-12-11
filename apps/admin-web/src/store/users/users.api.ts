import { toApiError } from '../../services/api/api.service';
import { createAsyncThunk } from '@reduxjs/toolkit';
import {
  createUserRequest,
  updateUserStatusRequest,
  createResearcherRequest,
  createAdministratorRequest,
  createCommitteeMemberRequest,
  downloadUserCoepDocumentRequest,
  getUsersRequest,
  getActiveCommitteeMembersRequest,
  createUserAuthEvaluationRequest,
} from '../../services/users/users.service';
import { downloadBlob } from '../../utils/download-file';
import type { ApiError } from '../../types/api.types';
import type {
  UserApiError,
  UserListItem,
  UpdateUserStatusInput,
  CreateUserInput,
  CreateAdministratorInput,
  CreateCommitteeMemberInput,
  User,
  UserListParams,
  UserListResponse,
  UserAuthEvaluation,
  UserAuthEvaluationInput,
} from '../../types/user.types';

export const getUsers = createAsyncThunk<
  UserListResponse,
  UserListParams,
  { rejectValue: ApiError }
>('users/getUsers', async (params, { rejectWithValue }) => {
  try {
    return await getUsersRequest(params);
  } catch (error) {
    return rejectWithValue(toApiError(error));
  }
});

export const getActiveCommitteeMembers = createAsyncThunk<
  UserListItem[],
  { search?: string },
  { rejectValue: ApiError }
>('users/getActiveCommitteeMembers', async ({ search }, { rejectWithValue }) => {
  try {
    return await getActiveCommitteeMembersRequest(search);
  } catch (error) {
    return rejectWithValue(toApiError(error));
  }
});

// ! Se possível melhorar o nome da função.
/** Cadastro público de Pesquisador. Endpoint público, sem auth. */
export const createUser = createAsyncThunk<User, CreateUserInput, { rejectValue: UserApiError }>(
  'users/createUser',
  async (input, { rejectWithValue }) => {
    try {
      return await createUserRequest(input);
    } catch (error) {
      return rejectWithValue(toApiError(error));
    }
  },
);

/** Cadastro privado de Pesquisador. Endpoint autenticado. */
export const createResearcher = createAsyncThunk<
  User,
  CreateUserInput,
  { rejectValue: UserApiError }
>('users/createResearcher', async (input, { rejectWithValue }) => {
  try {
    return await createResearcherRequest(input);
  } catch (error) {
    return rejectWithValue(toApiError(error));
  }
});

/** Cadastro privado de Administrador. */
export const createAdministrator = createAsyncThunk<
  User,
  CreateAdministratorInput,
  { rejectValue: UserApiError }
>('users/createAdministrator', async (input, { rejectWithValue }) => {
  try {
    return await createAdministratorRequest(input);
  } catch (error) {
    return rejectWithValue(toApiError(error));
  }
});

/** Cadastro privado de Membro do Comitê. */
export const createCommitteeMember = createAsyncThunk<
  User,
  CreateCommitteeMemberInput,
  { rejectValue: UserApiError }
>('users/createCommitteeMember', async (input, { rejectWithValue }) => {
  try {
    return await createCommitteeMemberRequest(input);
  } catch (error) {
    return rejectWithValue(toApiError(error));
  }
});

export const downloadUserCoepDocument = createAsyncThunk<
  { filename: string },
  number,
  { rejectValue: ApiError }
>('users/downloadCoepDocument', async (userId, { rejectWithValue }) => {
  try {
    const file = await downloadUserCoepDocumentRequest(userId);
    downloadBlob(file);
    return { filename: file.filename };
  } catch (error) {
    return rejectWithValue(toApiError(error));
  }
});

export const updateUserStatus = createAsyncThunk<
  UserListItem,
  UpdateUserStatusInput,
  { rejectValue: ApiError }
>('users/updateStatus', async (input, { rejectWithValue }) => {
  try {
    return await updateUserStatusRequest(input);
  } catch (error) {
    return rejectWithValue(toApiError(error));
  }
});

export const createUserAuthEvaluation = createAsyncThunk<
  UserAuthEvaluation,
  { userId: number } & UserAuthEvaluationInput,
  { rejectValue: ApiError }
>(
  'users/createUserAuthEvaluation',
  async ({ userId, status, justification }, { rejectWithValue }) => {
    try {
      return await createUserAuthEvaluationRequest(userId, status, justification);
    } catch (error) {
      return rejectWithValue(toApiError(error));
    }
  },
);
