import { requestJson } from '../api/api.service';

import type { UserAccountStatus } from '@niar/contracts';
import type {
  AuthUser,
  ChangePasswordInput,
  UpdateProfileInput,
  UserRole,
} from '../../types/user.types';

type SessionProfileApiResponse = {
  phone: string | null;
  institution: string | null;
  organizational_unit: string | null;
  contact_address: string | null;
};

type SessionUserApiResponse = {
  id: number;
  email: string;
  full_name: string;
  role: UserRole;
  account_status: UserAccountStatus;
  profile?: SessionProfileApiResponse | null;
  researcher_profile?: { research_area: string | null; position: string | null } | null;
  coep?: {
    caae: string;
    opinion_number: string;
    approval_date: string;
    document_filename: string;
  } | null;
  committee_profile?: {
    specialty: {
      id: number;
      code: string;
      name: string;
    };
  } | null;
};

/** Corpo aceito pelo PATCH /auth/me. password_confirmation não existe no contrato. */
export type UpdateAuthUserRequestInput =
  | { operation: 'updateProfile'; data: UpdateProfileInput }
  | { operation: 'changePassword'; data: ChangePasswordInput };

export function toAuthUser(response: SessionUserApiResponse): AuthUser {
  return {
    id: response.id,
    name: response.full_name,
    email: response.email,
    role: response.role,
    accountStatus: response.account_status,
    ...(response.profile
      ? {
          profile: {
            phone: response.profile.phone,
            institution: response.profile.institution,
            organizationalUnit: response.profile.organizational_unit,
            contactAddress: response.profile.contact_address,
          },
        }
      : {}),
    ...(response.researcher_profile
      ? {
          researcherProfile: {
            researchArea: response.researcher_profile.research_area,
            position: response.researcher_profile.position,
          },
        }
      : {}),
    ...(response.coep
      ? {
          coep: {
            caae: response.coep.caae,
            opinionNumber: response.coep.opinion_number,
            approvalDate: response.coep.approval_date,
            documentFilename: response.coep.document_filename,
          },
        }
      : {}),
    ...(response.committee_profile
      ? {
          committeeProfile: {
            specialty: {
              id: response.committee_profile.specialty.id,
              code: response.committee_profile.specialty.code,
              name: response.committee_profile.specialty.name,
            },
          },
        }
      : {}),
  };
}

/** camelCase da UI para snake_case da API, sem campos vazios. */
export function toUpdateAuthUserBody(input: UpdateAuthUserRequestInput) {
  if (input.operation === 'changePassword') {
    return {
      current_password: input.data.currentPassword,
      password: input.data.password,
    };
  }

  const body: Record<string, string> = {};
  const fullName = input.data.fullName?.trim();
  const email = input.data.email?.trim();
  const phone = input.data.phone?.trim();

  if (fullName) body.full_name = fullName;
  if (email) body.email = email;
  if (phone) body.phone = phone;

  return body;
}

export async function updateAuthUserRequest(input: UpdateAuthUserRequestInput): Promise<AuthUser> {
  return toAuthUser(
    await requestJson<SessionUserApiResponse>('/auth/me', {
      method: 'PATCH',
      body: JSON.stringify(toUpdateAuthUserBody(input)),
    }),
  );
}
