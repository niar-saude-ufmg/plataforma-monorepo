import { ACCESS_TOKEN_STORAGE_KEY } from '@niar/auth';
import { API_MESSAGES } from '@niar/contracts';
import type { ApiError } from '../../types/api.types';
import { getFilenameFromContentDisposition, type DownloadedFile } from '../../utils/download-file';

export function getAdminApiBaseUrl() {
  const configuredUrl = import.meta.env.VITE_ADMIN_API_URL?.trim();
  if (configuredUrl) return configuredUrl.replace(/\/+$/, '');
  return typeof window !== 'undefined' && window.location?.origin
    ? `${window.location.origin}/api/admin`
    : '/api/admin';
}

/** Apenas lê o erro da API; não valida formulários nem deduz regras por status. */
export function normalizeApiError(status: number | string, body?: unknown): ApiError {
  const record = typeof body === 'object' && body !== null ? body : undefined;
  let message: string | undefined;
  if (record && 'error' in record && typeof record.error === 'string') message = record.error;
  else if (record && 'message' in record && typeof record.message === 'string')
    message = record.message;
  else if (record && 'errors' in record && Array.isArray(record.errors)) {
    message = record.errors
      .flatMap((issue: unknown) =>
        typeof issue === 'object' &&
        issue !== null &&
        'message' in issue &&
        typeof issue.message === 'string'
          ? [issue.message]
          : [],
      )
      .join(' ');
  }
  return {
    status: typeof status === 'number' ? status : undefined,
    message:
      message?.trim() ||
      (status === 'FETCH_ERROR' ? API_MESSAGES.networkError : API_MESSAGES.operationFailed),
  };
}

/** Preserva o erro normalizado do service para rejectWithValue. */
export function toApiError(error: unknown): ApiError {
  if (
    !(error instanceof Error) &&
    typeof error === 'object' &&
    error !== null &&
    'message' in error &&
    typeof error.message === 'string'
  ) {
    return {
      message: error.message,
      status: 'status' in error && typeof error.status === 'number' ? error.status : undefined,
    };
  }
  return normalizeApiError('UNKNOWN_ERROR');
}

async function requestResponse(
  path: string,
  init: RequestInit = {},
  authenticated = true,
): Promise<Response> {
  const token = authenticated ? window.localStorage.getItem(ACCESS_TOKEN_STORAGE_KEY) : null;
  let response: Response;
  try {
    response = await fetch(`${getAdminApiBaseUrl()}${path}`, {
      ...init,
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(typeof init.body === 'string' ? { 'Content-Type': 'application/json' } : {}),
        ...init.headers,
      },
    });
  } catch {
    throw normalizeApiError('FETCH_ERROR');
  }
  if (!response.ok) {
    const body: unknown = await response.json().catch(() => undefined);
    throw normalizeApiError(response.status, body);
  }
  return response;
}

export async function requestJson<T>(
  path: string,
  init: RequestInit = {},
  authenticated = true,
): Promise<T> {
  const response = await requestResponse(path, init, authenticated);
  try {
    const body: unknown = await response.json();
    if (body === undefined || body === null) throw new Error(API_MESSAGES.invalidResponse);
    return body as T;
  } catch {
    throw { status: response.status, message: API_MESSAGES.invalidResponse } satisfies ApiError;
  }
}

export async function requestDownload(
  path: string,
  fallbackFilename: string,
): Promise<DownloadedFile> {
  const response = await requestResponse(path);
  return {
    blob: await response.blob(),
    filename: getFilenameFromContentDisposition(
      response.headers.get('Content-Disposition'),
      fallbackFilename,
    ),
  };
}
