import { ACCESS_TOKEN_STORAGE_KEY } from '@niar/auth';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  listQuestionnaires,
  getQuestionnaire,
  createQuestionnaire,
  updateQuestionnaire,
  publishQuestionnaire,
} from './questionnaires.service';

const record = {
  id: 1,
  key: 'entrada',
  title: 'Entrada',
  version: 2,
  use_in_project: false,
  is_active: false,
  published_at: null,
  created_at: '2026-12-01',
  updated_at: '2026-12-02',
  definition_json: { key: 'entrada', title: 'Entrada', version: 2, sections: [] },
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

describe('questionnaires service', () => {
  it('envia filtros false e paginação com bearer e preserva o JSON da definição', async () => {
    const fetch = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(
        response({
          items: [record],
          pagination: { page: 2, page_size: 5, total_items: 8, total_pages: 2 },
        }),
      );
    const result = await listQuestionnaires({
      key: 'entrada',
      isActive: false,
      useInProject: false,
      page: 2,
      pageSize: 5,
    });
    expect(fetch.mock.calls[0][0]).toBe(
      'http://localhost:3333/api/admin/questionnaires?key=entrada&is_active=false&use_in_project=false&page=2&page_size=5',
    );
    expect(new Headers(fetch.mock.calls[0][1]?.headers).get('Authorization')).toBe(
      'Bearer test-token',
    );
    expect(result).toMatchObject({
      items: [
        {
          id: 1,
          useInProject: false,
          isActive: false,
          publishedAt: null,
          definitionJson: record.definition_json,
        },
      ],
      pagination: { page: 2, pageSize: 5, totalItems: 8 },
    });
  });
  it('publica por POST sem criar outra versão nem enviar definição no corpo', async () => {
    const fetch = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(response({ ...record, is_active: true, published_at: '2026-12-03' }));
    expect(await publishQuestionnaire(1)).toMatchObject({
      id: 1,
      isActive: true,
      publishedAt: '2026-12-03',
    });
    expect(fetch.mock.calls[0][0]).toBe('http://localhost:3333/api/admin/questionnaires/1/publish');
    expect(fetch.mock.calls[0][1]?.method).toBe('POST');
    expect(fetch.mock.calls[0][1]?.body).toBeUndefined();
  });
  it.each([401, 403, 404, 409])(
    'preserva o status HTTP %s e trata erros de acesso e conflitos',
    async (status) => {
      vi.spyOn(globalThis, 'fetch').mockResolvedValue(
        response({ error: 'Esta versão já foi publicada.' }, status),
      );
      const result = publishQuestionnaire(1);
      await expect(result).rejects.toMatchObject({ status });
      if (status === 409)
        await expect(result).rejects.toMatchObject({ message: 'Esta versão já foi publicada.' });
    },
  );
  it('normaliza falha de rede', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('offline'));
    await expect(listQuestionnaires()).rejects.toEqual({
      message: 'Não foi possível conectar ao servidor. Tente novamente.',
    });
  });
});

describe('Questionnaires operações do formulário', () => {
  it('busca detalhe sem depender de seleção da tabela', async () => {
    const fetch = vi.spyOn(globalThis, 'fetch').mockResolvedValue(response(record));
    expect(await getQuestionnaire(1)).toMatchObject({
      id: 1,
      definitionJson: record.definition_json,
    });
    expect(fetch.mock.calls[0][0]).toBe('http://localhost:3333/api/admin/questionnaires/1');
  });
  it('envia o contrato de criação intacto em JSON por POST', async () => {
    const fetch = vi.spyOn(globalThis, 'fetch').mockResolvedValue(response(record));
    const input = { key: 'entrada', title: 'Entrada', sections: [], use_in_project: true };
    await createQuestionnaire(input);
    expect(fetch.mock.calls[0][0]).toBe('http://localhost:3333/api/admin/questionnaires');
    expect(fetch.mock.calls[0][1]?.method).toBe('POST');
    expect(JSON.parse(String(fetch.mock.calls[0][1]?.body))).toEqual(input);
    expect(new Headers(fetch.mock.calls[0][1]?.headers).get('Content-Type')).toBe(
      'application/json',
    );
  });
  it('envia somente o payload de edição pelo método PATCH', async () => {
    const fetch = vi.spyOn(globalThis, 'fetch').mockResolvedValue(response(record));
    const input = { sections: [], information: null };
    await updateQuestionnaire(1, input);
    expect(fetch.mock.calls[0][0]).toBe('http://localhost:3333/api/admin/questionnaires/1');
    expect(fetch.mock.calls[0][1]?.method).toBe('PATCH');
    expect(JSON.parse(String(fetch.mock.calls[0][1]?.body))).toEqual(input);
  });
});
