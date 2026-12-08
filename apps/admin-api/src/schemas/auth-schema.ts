import { API_MESSAGES } from "@niar/contracts";
import { z } from "zod";
import type { UserAccountStatus, UserRole } from "@niar/contracts";
import type {
  CoepResponse,
  CommitteeProfileResponse,
  ResearcherProfileResponse,
  UserProfileResponse
} from "./user-schema.js";

export const loginSchema = z.object({
  email: z.string().email({ message: API_MESSAGES.invalidEmail }),
  password: z.string().min(1, { message: API_MESSAGES.passwordRequired })
});

export type LoginInput = z.infer<typeof loginSchema>;

// PATCH /auth/me: nome, e-mail, telefone do pesquisador e senha. ".strict()"
// recusa qualquer outra chave com 400.
export const updateMeSchema = z
  .object({
    full_name: z.string().min(1, { message: API_MESSAGES.fullNameRequired }).optional(),
    email: z.string().email({ message: API_MESSAGES.invalidEmail }).optional(),
    phone: z.string().min(1, { message: API_MESSAGES.phoneRequired }).max(50).optional(),
    current_password: z.string().min(1, { message: API_MESSAGES.currentPasswordRequired }).optional(),
    password: z.string().min(8, { message: API_MESSAGES.passwordTooShort }).optional()
  })
  .strict()
  // Trocar a senha exige current_password; se ela confere é o service que checa.
  .refine((data) => !data.password || Boolean(data.current_password), {
    message: API_MESSAGES.currentPasswordRequiredForChange,
    path: ["current_password"]
  })
  // Corpo sem nenhum campo editável não tem o que atualizar.
  .refine(
    (data) =>
      data.full_name !== undefined ||
      data.email !== undefined ||
      data.phone !== undefined ||
      data.password !== undefined,
    { message: API_MESSAGES.updateFieldsRequired }
  );

export type UpdateMeInput = z.infer<typeof updateMeSchema>;

// Formato único da sessão, usado pelo GET e pelo PATCH /auth/me.
export type SessionUserResponse = {
  id: number;
  email: string;
  full_name: string;
  role: UserRole;
  account_status: UserAccountStatus;
  profile?: UserProfileResponse;
  researcher_profile?: ResearcherProfileResponse;
  coep?: CoepResponse;
  committee_profile?: CommitteeProfileResponse;
};
