import type { CreateProjectSectionTemplateInput } from '@niar/contracts';
import { z } from 'zod';

export type ProjectTemplateGuidanceDraft = { editorId: string; value: string };
export type ProjectTemplateSectionDraft = {
  editorId: string;
  key: string;
  label: string;
  required: boolean;
  prompt: string;
  guidance: ProjectTemplateGuidanceDraft[];
};
export type ProjectTemplateDraft = {
  templateKey: string;
  name: string;
  schemaVersion: number;
  sections: ProjectTemplateSectionDraft[];
};

export type ProjectTemplateDetailsErrors = Partial<Record<'template_key' | 'name', string>>;
export type ProjectTemplateSectionErrors = Partial<Record<'key' | 'label' | 'prompt', string>>;
export type ProjectTemplateFormErrors = {
  details: ProjectTemplateDetailsErrors;
  sections: Record<string, ProjectTemplateSectionErrors>;
  form?: string;
};

const IDENTIFIER_PATTERN = /^[a-z][a-z0-9]*(?:[_-][a-z0-9]+)*$/;
const IDENTIFIER_MESSAGE = 'Use letras minúsculas, números, underline ou hífen, sem acentos.';

const identifier = (label: string, max: number) => z.string().trim()
  .min(1, `Informe a ${label}.`)
  .max(max, `Use até ${max} caracteres.`)
  .regex(IDENTIFIER_PATTERN, IDENTIFIER_MESSAGE);

const detailsSchema = z.object({
  template_key: identifier('chave do template', 100),
  name: z.string().trim().min(1, 'Informe o nome do template.').max(255, 'Use até 255 caracteres.'),
});

const sectionSchema = z.object({
  key: identifier('chave da seção', 50),
  label: z.string().trim().min(1, 'Informe o título da seção.').max(255, 'Use até 255 caracteres.'),
});

export const emptyProjectTemplateErrors = (): ProjectTemplateFormErrors => ({ details: {}, sections: {} });

export const hasProjectTemplateErrors = (errors: ProjectTemplateFormErrors) =>
  Boolean(errors.form) || Object.keys(errors.details).length > 0 || Object.keys(errors.sections).length > 0;

/** Converte o rascunho no formato do contrato, sem a identidade local dos cards */
export function toProjectTemplateInput(draft: ProjectTemplateDraft): CreateProjectSectionTemplateInput {
  return {
    template_key: draft.templateKey.trim(),
    name: draft.name.trim(),
    definition_json: {
      schema_version: draft.schemaVersion,
      sections: draft.sections.map((section) => ({
        key: section.key.trim(),
        label: section.label.trim(),
        guidance: section.guidance.map(({ value }) => value.trim()).filter(Boolean),
        prompt: section.prompt.trim(),
        required: section.required,
      })),
    },
  };
}

/** Valida o rascunho contra as regras do contrato e devolve erros por card */
export function validateProjectTemplateDraft(draft: ProjectTemplateDraft): ProjectTemplateFormErrors {
  const errors = emptyProjectTemplateErrors();
  const details = detailsSchema.safeParse({ template_key: draft.templateKey, name: draft.name });
  if (!details.success) {
    details.error.issues.forEach(({ path, message }) => {
      const field = path[0] as keyof ProjectTemplateDetailsErrors;
      errors.details[field] ??= message;
    });
  }

  if (draft.sections.length === 0) errors.form = 'Adicione ao menos uma seção.';

  const keyCount = new Map<string, number>();
  draft.sections.forEach(({ key }) => {
    const normalized = key.trim();
    if (normalized) keyCount.set(normalized, (keyCount.get(normalized) ?? 0) + 1);
  });

  draft.sections.forEach((section) => {
    const sectionErrors: ProjectTemplateSectionErrors = {};
    const result = sectionSchema.safeParse({ key: section.key, label: section.label });
    if (!result.success) {
      result.error.issues.forEach(({ path, message }) => {
        const field = path[0] as keyof ProjectTemplateSectionErrors;
        sectionErrors[field] ??= message;
      });
    }
    if (!sectionErrors.key && (keyCount.get(section.key.trim()) ?? 0) > 1) {
      sectionErrors.key = 'Esta chave já está em outra seção.';
    }
    if (Object.keys(sectionErrors).length > 0) errors.sections[section.editorId] = sectionErrors;
  });

  return errors;
}
