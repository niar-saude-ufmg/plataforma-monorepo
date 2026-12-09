import { requestJson, requestDownload } from '../api/api.service';

import type {
  UpdateUserStatusInput,
  CreateUserInput,
  CreateAdministratorInput,
  CreateCommitteeMemberInput,
  User,
  UserListItem,
  UserListParams,
  UserListResponse,
  UserRole,
  UserAuthEvaluation,
  UserAuthEvaluationInput,
} from '../../types/user.types';

import { type DownloadedFile } from '../../utils/download-file';
import type { UserAccountStatus } from '@niar/contracts';

type CreateUserApiResponse = {
  id: number;
  full_name: string;
  email: string;
  role: UserRole;
  created_at: string;
};

type UserListApiResponse = {
  id: number;
  full_name: string;
  email: string;
  role: UserListItem['role'];
  account_status: UserListItem['accountStatus'];
  created_at: string;
  profile: {
    phone: string | null;
    institution: string | null;
    organizational_unit: string | null;
    contact_address: string | null;
  } | null;
  researcher_profile: {
    research_area: string | null;
    position: string | null;
  } | null;
  committee_profile: {
    specialty: {
      id: number;
      code: string;
      name: string;
    };
  } | null;
  coep: {
    caae: string;
    opinion_number: string;
    approval_date: string;
    document_filename: string;
  } | null;
  latest_auth_evaluation: {
    id: number;
    user_id: number;
    status: UserListItem['accountStatus'];
    justification: string | null;
    evaluated_by_user_id: number | null;
    evaluated_at: string | null;
    created_at: string;
    user_coep_data_id: number | null;
  } | null;
};

type UserListApiPage = {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
};

export function toUser(response: CreateUserApiResponse): User {
  return {
    id: response.id,
    fullName: response.full_name,
    email: response.email,
    role: response.role,
    createdAt: response.created_at,
  };
}

export function toUserListItem(response: UserListApiResponse): UserListItem {
  return {
    id: response.id,
    fullName: response.full_name,
    email: response.email,
    role: response.role,
    accountStatus: response.account_status,
    createdAt: response.created_at,
    profile: response.profile
      ? {
          phone: response.profile.phone,
          institution: response.profile.institution,
          organizationalUnit: response.profile.organizational_unit,
          contactAddress: response.profile.contact_address,
        }
      : null,
    researcherProfile: response.researcher_profile
      ? {
          researchArea: response.researcher_profile.research_area,
          position: response.researcher_profile.position,
        }
      : null,
    committeeProfile: response.committee_profile
      ? {
          specialty: response.committee_profile.specialty,
        }
      : null,
    coep: response.coep
      ? {
          caae: response.coep.caae,
          opinionNumber: response.coep.opinion_number,
          approvalDate: response.coep.approval_date,
          documentFilename: response.coep.document_filename,
        }
      : null,
    latestAuthEvaluation: response.latest_auth_evaluation
      ? {
          id: response.latest_auth_evaluation.id,
          userId: response.latest_auth_evaluation.user_id,
          status: response.latest_auth_evaluation.status,
          justification: response.latest_auth_evaluation.justification,
          evaluatedByUserId: response.latest_auth_evaluation.evaluated_by_user_id,
          evaluatedAt: response.latest_auth_evaluation.evaluated_at,
          createdAt: response.latest_auth_evaluation.created_at,
          userCoepDataId: response.latest_auth_evaluation.user_coep_data_id,
        }
      : null,
  };
}

export function toUserListPagination(response: UserListApiPage) {
  return {
    page: response.page,
    pageSize: response.page_size,
    totalItems: response.total_items,
    totalPages: response.total_pages,
  };
}

export async function getUsersRequest(params: UserListParams = {}): Promise<UserListResponse> {
  const query = new URLSearchParams();
  if (params.search) query.set('search', params.search);
  if (params.role) query.set('role', params.role);
  if (params.accountStatus) query.set('account_status', params.accountStatus);
  if (params.page !== undefined) query.set('page', String(params.page));
  if (params.pageSize !== undefined) query.set('page_size', String(params.pageSize));

  const queryString = query.toString();
  const list = await requestJson<{ items: UserListApiResponse[]; pagination: UserListApiPage }>(
    `/users${queryString ? `?${queryString}` : ''}`,
  );
  return {
    items: list.items.map(toUserListItem),
    pagination: toUserListPagination(list.pagination),
  };
}

export async function getActiveCommitteeMembersRequest(search?: string): Promise<UserListItem[]> {
  const members: UserListItem[] = [];
  let page = 1;
  let totalPages = 1;

  do {
    const response = await getUsersRequest({
      search: search?.trim() || undefined,
      role: 'committee',
      accountStatus: 'active',
      page,
      pageSize: 100,
    });
    members.push(...response.items);
    totalPages = response.pagination.totalPages;
    page += 1;
  } while (page <= totalPages);

  return members;
}

export function toCreateUserFormData(input: CreateUserInput) {
  const formData = new FormData();
  formData.append('full_name', input.fullName.trim());
  formData.append('email', input.email.trim());
  formData.append('password', input.password);
  formData.append(
    'profile',
    JSON.stringify({
      phone: input.profile.phone.trim(),
      institution: input.profile.institution.trim(),
      organizational_unit: input.profile.organizationalUnit.trim(),
      contact_address: input.profile.contactAddress.trim(),
    }),
  );
  formData.append(
    'researcher_profile',
    JSON.stringify({
      research_area: input.researcherProfile.researchArea.trim(),
      position: input.researcherProfile.position.trim(),
    }),
  );
  formData.append(
    'coep',
    JSON.stringify({
      caae: input.coep.caae.trim(),
      opinion_number: input.coep.opinionNumber.trim(),
      approval_date: input.coep.approvalDate,
    }),
  );
  formData.append('coep_document', input.coep.document, input.coep.document.name);

  return formData;
}

export async function createUserRequest(input: CreateUserInput): Promise<User> {
  return toUser(
    await requestJson<CreateUserApiResponse>(
      '/users',
      { method: 'POST', body: toCreateUserFormData(input) },
      false,
    ),
  );
}

async function postUserJson(path: string, body: Record<string, unknown>): Promise<User> {
  return toUser(
    await requestJson<CreateUserApiResponse>(path, { method: 'POST', body: JSON.stringify(body) }),
  );
}

export async function createResearcherRequest(input: CreateUserInput): Promise<User> {
  return toUser(
    await requestJson<CreateUserApiResponse>('/users/researchers', {
      method: 'POST',
      body: toCreateUserFormData(input),
    }),
  );
}

export function createAdministratorRequest(input: CreateAdministratorInput): Promise<User> {
  return postUserJson('/users/administrators', {
    full_name: input.fullName.trim(),
    email: input.email.trim(),
    password: input.password,
  });
}

export function createCommitteeMemberRequest(input: CreateCommitteeMemberInput): Promise<User> {
  return postUserJson('/users/committee-members', {
    full_name: input.fullName.trim(),
    email: input.email.trim(),
    password: input.password,
    specialty_id: input.specialtyId,
  });
}

export function downloadUserCoepDocumentRequest(userId: number): Promise<DownloadedFile> {
  return requestDownload(`/users/${userId}/coep-document`, `parecer-coep-${userId}.pdf`);
}

export async function updateUserStatusRequest(input: UpdateUserStatusInput): Promise<UserListItem> {
  return toUserListItem(
    await requestJson<UserListApiResponse>(`/users/${input.userId}/auth-evaluation`, {
      method: 'PATCH',
      body: JSON.stringify({ status: input.status }),
    }),
  );
}

type UserAuthEvaluationApiResponse = {
  id: number;
  user_id: number;
  status: UserAccountStatus;
  justification: string | null;
  evaluated_by_user_id: number | null;
  evaluated_at: string | null;
  created_at: string;
  user_coep_data_id: number | null;
};

export function toUserAuthEvaluation(response: UserAuthEvaluationApiResponse): UserAuthEvaluation {
  return {
    id: response.id,
    userId: response.user_id,
    status: response.status,
    justification: response.justification,
    evaluatedByUserId: response.evaluated_by_user_id,
    evaluatedAt: response.evaluated_at,
    createdAt: response.created_at,
    userCoepDataId: response.user_coep_data_id,
  };
}

export async function createUserAuthEvaluationRequest(
  userId: number,
  status: UserAuthEvaluationInput['status'],
  justification?: string,
): Promise<UserAuthEvaluation> {
  return toUserAuthEvaluation(
    await requestJson<UserAuthEvaluationApiResponse>(`/users/${userId}/auth-evaluation`, {
      method: 'POST',
      body: JSON.stringify({ status, ...(justification !== undefined ? { justification } : {}) }),
    }),
  );
}
