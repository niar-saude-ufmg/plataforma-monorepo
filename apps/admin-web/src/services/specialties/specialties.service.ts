import { requestJson } from '../api/api.service';

import type {
  CreateSpecialtyInput,
  SpecialtyListParams,
  SpecialtyListResponse,
  Specialty,
  UpdateSpecialtyInput,
} from '../../types/specialty.types';

type SpecialtyApiResponse = {
  id: number;
  code: string;
  name: string;
  description: string;
  guidance_context: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

type SpecialtyListApiResponse = {
  items: SpecialtyApiResponse[];
  pagination: {
    page: number;
    page_size: number;
    total_items: number;
    total_pages: number;
  };
};

const toSpecialty = (response: SpecialtyApiResponse): Specialty => ({
  id: response.id,
  code: response.code,
  name: response.name,
  description: response.description,
  guidanceContext: response.guidance_context,
  isActive: response.is_active,
  createdAt: response.created_at,
  updatedAt: response.updated_at,
});

export const listSpecialties = async (
  params: SpecialtyListParams = {},
): Promise<SpecialtyListResponse> => {
  const searchParams = new URLSearchParams();

  if (params.query) searchParams.set('query', params.query);
  if (params.isActive !== undefined) searchParams.set('is_active', String(params.isActive));
  if (params.page !== undefined) searchParams.set('page', String(params.page));
  if (params.pageSize !== undefined) searchParams.set('page_size', String(params.pageSize));

  const queryString = searchParams.toString();
  const response = await requestJson<SpecialtyListApiResponse>(
    `/specialties${queryString ? `?${queryString}` : ''}`,
  );

  return {
    items: response.items.map(toSpecialty),
    pagination: {
      page: response.pagination.page,
      pageSize: response.pagination.page_size,
      totalItems: response.pagination.total_items,
      totalPages: response.pagination.total_pages,
    },
  };
};

export const createSpecialty = async (input: CreateSpecialtyInput): Promise<Specialty> => {
  const response = await requestJson<SpecialtyApiResponse>('/specialties', {
    method: 'POST',
    body: JSON.stringify({
      code: input.code.trim(),
      name: input.name.trim(),
      description: input.description,
      guidance_context: input.guidanceContext,
    }),
  });

  return toSpecialty(response);
};

export const updateSpecialty = async (
  id: number,
  input: UpdateSpecialtyInput,
): Promise<Specialty> => {
  const response = await requestJson<SpecialtyApiResponse>(`/specialties/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({
      name: input.name?.trim(),
      description: input.description,
      guidance_context: input.guidanceContext,
    }),
  });

  return toSpecialty(response);
};

export const updateSpecialtyStatus = async (id: number, isActive: boolean): Promise<Specialty> => {
  const response = await requestJson<SpecialtyApiResponse>(`/specialties/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ is_active: isActive }),
  });

  return toSpecialty(response);
};
