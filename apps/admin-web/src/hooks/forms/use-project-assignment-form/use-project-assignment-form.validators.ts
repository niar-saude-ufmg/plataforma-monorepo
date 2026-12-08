import { z } from 'zod';

export const projectAssignmentSchema = (mode: 'select-member' | 'self') =>
  z
    .object({
      selectedMemberId: z.number().int().positive().nullable(),
      selfAssignmentConfirmed: z.boolean(),
    })
    .superRefine((values, context) => {
      if (mode === 'select-member' && values.selectedMemberId === null) {
        context.addIssue({
          code: 'custom',
          path: ['selectedMemberId'],
          message: 'Selecione um membro do Comitê.',
        });
      }
      if (mode === 'self' && !values.selfAssignmentConfirmed) {
        context.addIssue({
          code: 'custom',
          path: ['selfAssignmentConfirmed'],
          message: 'Confirme que deseja atribuir este projeto para você.',
        });
      }
    });

export type ProjectAssignmentFormValues = z.infer<ReturnType<typeof projectAssignmentSchema>>;
