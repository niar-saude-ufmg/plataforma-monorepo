import { useCallback, useId, useRef, useState } from 'react';
import type { CreateProjectSectionTemplateInput, ProjectSection } from '@niar/contracts';
import type { ProjectTemplate } from '../../../types/project-template.types';
import {
  emptyProjectTemplateErrors,
  hasProjectTemplateErrors,
  toProjectTemplateInput,
  validateProjectTemplateDraft,
  type ProjectTemplateDetailsErrors,
  type ProjectTemplateDraft,
  type ProjectTemplateFormErrors,
  type ProjectTemplateSectionDraft,
} from './use-project-template-form.validators';

export type {
  ProjectTemplateDraft,
  ProjectTemplateFormErrors,
  ProjectTemplateSectionDraft,
} from './use-project-template-form.validators';

export type ProjectTemplateDetailsValue = Pick<CreateProjectSectionTemplateInput, 'template_key' | 'name'>;

const DEFAULT_SCHEMA_VERSION = 1;

export function useProjectTemplateForm() {
  const prefix = useId();
  const counter = useRef(0);
  const createEditorId = useCallback(() => `${prefix}-${++counter.current}`, [prefix]);

  const emptySection = useCallback((): ProjectTemplateSectionDraft => ({
    editorId: createEditorId(),
    key: '',
    label: '',
    required: false,
    prompt: '',
    guidance: [{ editorId: createEditorId(), value: '' }],
  }), [createEditorId]);

  const [draft, setDraft] = useState<ProjectTemplateDraft>(() => ({
    templateKey: '',
    name: '',
    schemaVersion: DEFAULT_SCHEMA_VERSION,
    sections: [emptySection()],
  }));
  const [errors, setErrors] = useState<ProjectTemplateFormErrors>(emptyProjectTemplateErrors);

  // Preenche o formulário a partir de um registro sem mutar a origem
  const reset = useCallback((source?: ProjectTemplate | null) => {
    setErrors(emptyProjectTemplateErrors());
    setDraft(source ? {
      templateKey: source.templateKey,
      name: source.name,
      schemaVersion: source.definitionJson.schema_version,
      sections: source.definitionJson.sections.map((section) => ({
        editorId: createEditorId(),
        key: section.key,
        label: section.label,
        required: section.required,
        prompt: section.prompt ?? '',
        guidance: section.guidance.map((value) => ({ editorId: createEditorId(), value })),
      })),
    } : {
      templateKey: '',
      name: '',
      schemaVersion: DEFAULT_SCHEMA_VERSION,
      sections: [emptySection()],
    });
  }, [createEditorId, emptySection]);

  const clearDetailErrors = (fields: (keyof ProjectTemplateDetailsErrors)[]) => setErrors((current) => {
    const details = { ...current.details };
    fields.forEach((field) => delete details[field]);
    return { ...current, details };
  });

  const clearSectionErrors = (editorId: string, fields?: string[]) => setErrors((current) => {
    if (!current.sections[editorId]) return current;
    const sections = { ...current.sections };
    if (!fields) delete sections[editorId];
    else {
      const sectionErrors = { ...sections[editorId] };
      fields.forEach((field) => delete sectionErrors[field as keyof typeof sectionErrors]);
      if (Object.keys(sectionErrors).length) sections[editorId] = sectionErrors;
      else delete sections[editorId];
    }
    return { ...current, sections };
  });

  const updateSections = (update: (sections: ProjectTemplateSectionDraft[]) => ProjectTemplateSectionDraft[]) =>
    setDraft((current) => ({ ...current, sections: update(current.sections) }));

  const setDetails = (value: ProjectTemplateDetailsValue) => {
    const changed = (['template_key', 'name'] as const).filter((field) =>
      (field === 'template_key' ? draft.templateKey : draft.name) !== value[field]);
    setDraft((current) => ({ ...current, templateKey: value.template_key, name: value.name }));
    clearDetailErrors(changed);
  };

  const updateSection = (editorId: string, value: ProjectSection) => {
    const previous = draft.sections.find((section) => section.editorId === editorId);
    const changed = (['key', 'label', 'prompt'] as const).filter((field) => (previous?.[field] ?? '') !== (value[field] ?? ''));
    updateSections((sections) => sections.map((section) => section.editorId === editorId ? {
      ...section, key: value.key, label: value.label, required: value.required, prompt: value.prompt ?? '',
    } : section));
    clearSectionErrors(editorId, changed);
    setErrors((current) => current.form ? { ...current, form: undefined } : current);
  };

  const addSection = (afterEditorId: string) => {
    const created = emptySection();
    updateSections((sections) => {
      const index = sections.findIndex((section) => section.editorId === afterEditorId);
      const next = [...sections];
      next.splice(index + 1, 0, created);
      return next;
    });
  };

  const removeSection = (editorId: string) => {
    updateSections((sections) => sections.length > 1 ? sections.filter((section) => section.editorId !== editorId) : sections);
    clearSectionErrors(editorId);
  };

  const moveSection = (editorId: string, direction: -1 | 1) => updateSections((sections) => {
    const index = sections.findIndex((section) => section.editorId === editorId);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= sections.length) return sections;
    const next = [...sections];
    [next[index], next[target]] = [next[target], next[index]];
    return next;
  });

  const updateGuidance = (sectionId: string, guidanceId: string, value: string) => updateSections((sections) =>
    sections.map((section) => section.editorId === sectionId ? {
      ...section,
      guidance: section.guidance.map((row) => row.editorId === guidanceId ? { ...row, value } : row),
    } : section));

  const addGuidance = (sectionId: string, afterGuidanceId?: string) => {
    const created = { editorId: createEditorId(), value: '' };
    updateSections((sections) => sections.map((section) => {
      if (section.editorId !== sectionId) return section;
      const index = afterGuidanceId ? section.guidance.findIndex((row) => row.editorId === afterGuidanceId) : -1;
      const guidance = [...section.guidance];
      guidance.splice(index + 1, 0, created);
      return { ...section, guidance };
    }));
  };

  const removeGuidance = (sectionId: string, guidanceId: string) => updateSections((sections) =>
    sections.map((section) => section.editorId === sectionId && section.guidance.length > 1
      ? { ...section, guidance: section.guidance.filter((row) => row.editorId !== guidanceId) }
      : section));

  // Valida e devolve o payload do contrato, ou null quando há erros.
  const validate = (): CreateProjectSectionTemplateInput | null => {
    const nextErrors = validateProjectTemplateDraft(draft);
    setErrors(nextErrors);
    return hasProjectTemplateErrors(nextErrors) ? null : toProjectTemplateInput(draft);
  };

  return {
    draft,
    errors,
    reset,
    setDetails,
    updateSection,
    addSection,
    removeSection,
    moveSection,
    updateGuidance,
    addGuidance,
    removeGuidance,
    validate,
  };
}

export type ProjectTemplateFormController = ReturnType<typeof useProjectTemplateForm>;
