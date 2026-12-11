import { toApiError } from '../../services/api/api.service';
import { createAsyncThunk } from '@reduxjs/toolkit';
import { writePlatformSession } from '@niar/auth';
import { updateAuthUserRequest } from '../../services/auth/auth.service';
import type {
  AuthApiError,
  AuthUser,
  ChangePasswordInput,
  UpdateProfileInput,
} from '../../types/user.types';

/** O PATCH devolve a sessão inteira; a shell e o @niar/auth leem daqui. */
function syncPlatformSession(user: AuthUser) {
  writePlatformSession(user);
  return user;
}

export const updateProfile = createAsyncThunk<
  AuthUser,
  UpdateProfileInput,
  { rejectValue: AuthApiError }
>('auth/updateProfile', async (data, { rejectWithValue }) => {
  try {
    return syncPlatformSession(await updateAuthUserRequest({ operation: 'updateProfile', data }));
  } catch (error) {
    return rejectWithValue(toApiError(error));
  }
});

export const changePassword = createAsyncThunk<
  AuthUser,
  ChangePasswordInput,
  { rejectValue: AuthApiError }
>('auth/changePassword', async (data, { rejectWithValue }) => {
  try {
    return syncPlatformSession(await updateAuthUserRequest({ operation: 'changePassword', data }));
  } catch (error) {
    return rejectWithValue(toApiError(error));
  }
});
