import { vi } from 'vitest';
import type { ProjectQuestionnaireResponse } from '@niar/contracts';
import type { WizardSession } from '../../types/assistant.types';

export function projectSession(overrides: Partial<WizardSession> = {}): WizardSession {
  return {
    id: 12, wizard_type: 'project_doc', current_step: 'start', title: 'Pesquisa piloto',
    dataset_id: null, linked_project_id: null, section_data: {}, script_content: '',
    validation_result: {}, quality_checklist: {}, llm_model_used: '', messages: [],
    created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z',
    ...overrides,
  };
}

export function projectBackend({ form = null, session = projectSession(), saveError, createError }: {
  form?: ProjectQuestionnaireResponse | null;
  session?: WizardSession;
  saveError?: string;
  createError?: string;
} = {}) {
  let current = session;
  const fetcher = vi.fn(async (url: string, options?: RequestInit) => {
    const method = options?.method ?? 'GET';
    if (url.endsWith('/questionnaire/active')) return Response.json(form);
    if (url.endsWith('/projects') && method === 'POST') {
      if (createError) return Response.json({ detail: createError }, { status: 409 });
      const body = JSON.parse(String(options?.body));
      const enabled = form?.is_active && form.use_in_project && Boolean(form.published_at);
      current = projectSession({
        title: body.title,
        section_data: enabled && form ? { _questionnaire: { questionnaire_id: form.id, sections: {} } } : {},
      });
      return Response.json(current, { status: 201 });
    }
    if (url.endsWith(`/${current.id}/questionnaire`)) {
      return Response.json(current.section_data._questionnaire ? form : null);
    }
    if (url.endsWith(`/${current.id}/save-draft`) && method === 'POST') {
      if (saveError) return Response.json({ detail: saveError }, { status: 503 });
      const body = JSON.parse(String(options?.body));
      current = { ...current, title: body.title, section_data: { ...current.section_data, ...body.section_data } };
      return Response.json(current);
    }
    if (url.endsWith(`/projects/${current.id}`)) return Response.json(current);
    throw new Error(`Requisição não prevista: ${method} ${url}`);
  });
  return { fetcher, getSession: () => current };
}
