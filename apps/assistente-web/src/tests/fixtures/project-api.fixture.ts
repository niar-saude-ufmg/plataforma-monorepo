import { vi } from 'vitest';
import type { ProjectQuestionnaireResponse } from '@niar/contracts';
import type { WizardSession } from '../../types/assistant.types';

const PROJECT_SECTION_TEMPLATE = {
  id: 2,
  template_key: 'project_doc_sections',
  version: 2,
  sections: [
    { key: 'background', label: 'Contexto', guidance: ['Contexto do estudo'], required: true },
    { key: 'research_questions', label: 'Perguntas de Pesquisa / Hipóteses', guidance: ['Perguntas testáveis'], required: true },
  ],
};

export function projectSession(overrides: Partial<WizardSession> = {}): WizardSession {
  return {
    id: 12, wizard_type: 'project_doc', current_step: 'start', title: 'Pesquisa piloto',
    dataset_id: null, linked_project_id: null, section_data: {}, script_content: '',
    validation_result: {}, quality_checklist: {}, llm_model_used: '', messages: [],
    created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z',
    ...overrides,
  };
}

export function projectBackend({ form = null, session = projectSession(), saveError, createError, importError, qualityCheckError, qualityCheckResult, template }: {
  form?: ProjectQuestionnaireResponse | null;
  session?: WizardSession;
  saveError?: string;
  createError?: string;
  importError?: string;
  qualityCheckError?: string;
  qualityCheckResult?: WizardSession['quality_checklist'];
  template?: WizardSession['section_template'];
} = {}) {
  let current = session;
  const activeTemplate = template === undefined ? PROJECT_SECTION_TEMPLATE : template;
  if (activeTemplate && !current.section_template) current = { ...current, section_template: activeTemplate };
  const fetcher = vi.fn(async (url: string, options?: RequestInit) => {
    const method = options?.method ?? 'GET';
    if (url.endsWith('/questionnaire/active')) return Response.json(form);
    if (url.endsWith('/projects') && method === 'POST') {
      if (createError) return Response.json({ detail: createError }, { status: 409 });
      const body = JSON.parse(String(options?.body));
      const enabled = form?.is_active && form.use_in_project && Boolean(form.published_at);
      current = projectSession({
        title: body.title,
        section_template: activeTemplate,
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
    if (url.endsWith(`/${current.id}/import-text`) && method === 'POST') {
      if (importError) return Response.json({ detail: importError }, { status: 502 });
      const body = JSON.parse(String(options?.body));
      current = { ...current, section_data: { ...current.section_data, background: `Texto importado: ${body.full_text}` } };
      return Response.json(current);
    }
    if (url.endsWith(`/${current.id}/import-docx`) && method === 'POST') {
      if (importError) return Response.json({ detail: importError }, { status: 502 });
      current = { ...current, section_data: { ...current.section_data, background: 'Texto extraído do DOCX pela API' } };
      return Response.json(current);
    }
    if (url.endsWith(`/${current.id}/quality-check`) && method === 'POST') {
      if (qualityCheckError) return Response.json({ detail: qualityCheckError }, { status: 503 });
      const result = qualityCheckResult ?? { items: [
        { id: 'context', item: 'Contexto do estudo', passed: true, note: '', step: 'project' },
        { id: 'methods', item: 'Métodos do estudo', passed: false, note: 'Descreva o plano de análise.', step: 'project' },
      ] };
      current = { ...current, current_step: 'review', quality_checklist: result };
      return Response.json(result);
    }
    if (url.endsWith(`/projects/${current.id}`)) return Response.json(current);
    throw new Error(`Requisição não prevista: ${method} ${url}`);
  });
  return { fetcher, getSession: () => current };
}
