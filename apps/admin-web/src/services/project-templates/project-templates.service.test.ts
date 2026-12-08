import { ACCESS_TOKEN_STORAGE_KEY } from '@niar/auth';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  listProjectTemplates,
  getProjectTemplate,
  createProjectTemplate,
  updateProjectTemplate,
  publishProjectTemplate,
} from './project-templates.service';

const record = {
  id: 1,
  template_key: 'projeto',
  name: 'Projeto',
  version: 2,
  is_active: false,
  published_at: null,
  created_at: '2026-12-01',
  updated_at: '2026-12-02',
  definition_json: { schema_version: 1, sections: [] },
};
const response = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
beforeEach(() => {
  vi.stubEnv('VITE_ADMIN_API_URL', 'http://localhost:3333/api/admin/');
  localStorage.setItem(ACCESS_TOKEN_STORAGE_KEY, 'test-token');
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  localStorage.clear();
});

describe('project-section-templates service', () => {
  it('envia filtros false e paginação com bearer e preserva o JSON da definição', async () => {
    const fetch = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(
        response({
          items: [record],
          pagination: { page: 2, page_size: 5, total_items: 8, total_pages: 2 },
        }),
      );
    const result = await listProjectTemplates({
      templateKey: 'projeto',
      isActive: false,
      page: 2,
      pageSize: 5,
    });
    expect(fetch.mock.calls[0][0]).toBe(
      'http://localhost:3333/api/admin/project-section-templates?template_key=projeto&is_active=false&page=2&page_size=5',
    );
    expect(new Headers(fetch.mock.calls[0][1]?.headers).get('Authorization')).toBe(
      'Bearer test-token',
    );
    expect(result).toMatchObject({
      items: [
        { id: 1, isActive: false, publishedAt: null, definitionJson: record.definition_json },
      ],
      pagination: { page: 2, pageSize: 5, totalItems: 8 },
    });
  });
  it('publica por POST sem criar outra versão nem enviar definição no corpo', async () => {
    const fetch = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(response({ ...record, is_active: true, published_at: '2026-12-03' }));
    expect(await publishProjectTemplate(1)).toMatchObject({
      id: 1,
      isActive: true,
      publishedAt: '2026-12-03',
    });
    expect(fetch.mock.calls[0][0]).toBe(
      'http://localhost:3333/api/admin/project-section-templates/1/publish',
    );
    expect(fetch.mock.calls[0][1]?.method).toBe('POST');
    expect(fetch.mock.calls[0][1]?.body).toBeUndefined();
  });
  it.each([401, 403, 404, 409])(
    'preserva o status HTTP %s e trata erros de acesso e conflitos',
    async (status) => {
      vi.spyOn(globalThis, 'fetch').mockResolvedValue(
        response({ error: 'Esta versão já foi publicada.' }, status),
      );
      const result = publishProjectTemplate(1);
      await expect(result).rejects.toMatchObject({ status });
      if (status === 409)
        await expect(result).rejects.toMatchObject({ message: 'Esta versão já foi publicada.' });
    },
  );
  it('normaliza falha de rede', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('offline'));
    await expect(listProjectTemplates()).rejects.toEqual({
      message: 'Não foi possível conectar ao servidor. Tente novamente.',
    });
  });
});

describe('ProjectTemplates operações do formulário', () => {
  it('busca detalhe sem depender de seleção da tabela', async () => {
    const fetch = vi.spyOn(globalThis, 'fetch').mockResolvedValue(response(record));
    expect(await getProjectTemplate(1)).toMatchObject({
      id: 1,
      definitionJson: record.definition_json,
    });
    expect(fetch.mock.calls[0][0]).toBe(
      'http://localhost:3333/api/admin/project-section-templates/1',
    );
  });
  it('envia o contrato de criação intacto em JSON por POST', async () => {
    const fetch = vi.spyOn(globalThis, 'fetch').mockResolvedValue(response(record));
    const input = {
      template_key: 'projeto',
      name: 'Projeto',
      definition_json: { schema_version: 1, sections: [] },
    };
    await createProjectTemplate(input);
    expect(fetch.mock.calls[0][0]).toBe(
      'http://localhost:3333/api/admin/project-section-templates',
    );
    expect(fetch.mock.calls[0][1]?.method).toBe('POST');
    expect(JSON.parse(String(fetch.mock.calls[0][1]?.body))).toEqual(input);
    expect(new Headers(fetch.mock.calls[0][1]?.headers).get('Content-Type')).toBe(
      'application/json',
    );
  });
  it('envia somente o payload de edição pelo método PUT', async () => {
    const fetch = vi.spyOn(globalThis, 'fetch').mockResolvedValue(response(record));
    const input = { name: 'Novo nome', definition_json: { schema_version: 1, sections: [] } };
    await updateProjectTemplate(1, input);
    expect(fetch.mock.calls[0][0]).toBe(
      'http://localhost:3333/api/admin/project-section-templates/1',
    );
    expect(fetch.mock.calls[0][1]?.method).toBe('PUT');
    expect(JSON.parse(String(fetch.mock.calls[0][1]?.body))).toEqual(input);
  });
});
