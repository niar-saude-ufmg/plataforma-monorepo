import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { buildProjectTemplate } from '../../../test-utils/project-template';
import { useProjectTemplateForm } from './use-project-template-form';

const source = buildProjectTemplate({
  id: 3, templateKey: 'projeto', name: 'Projeto', version: 2, isActive: false, publishedAt: null,
  definitionJson: { schema_version: 2, sections: [
    { key: 'a', label: 'A', required: true, guidance: ['g1', 'g2'], prompt: 'p' },
    { key: 'b', label: 'B', required: false, guidance: [], prompt: '' },
  ] },
});

function setup() {
  const hook = renderHook(() => useProjectTemplateForm());
  act(() => hook.result.current.reset(source));
  return hook;
}
const sections = (hook: ReturnType<typeof setup>) => hook.result.current.draft.sections;

describe('useProjectTemplateForm', () => {
  it('começa com uma seção vazia e uma orientação', () => {
    const { result } = renderHook(() => useProjectTemplateForm());
    expect(result.current.draft.sections).toHaveLength(1);
    expect(result.current.draft.sections[0].guidance).toHaveLength(1);
    expect(result.current.draft.schemaVersion).toBe(1);
  });

  it('preenche a partir da origem sem mutar o registro', () => {
    const snapshot = structuredClone(source);
    const hook = setup();
    act(() => hook.result.current.updateGuidance(sections(hook)[0].editorId, sections(hook)[0].guidance[0].editorId, 'alterado'));
    act(() => hook.result.current.removeSection(sections(hook)[1].editorId));
    expect(source).toEqual(snapshot);
    expect(hook.result.current.draft.schemaVersion).toBe(2);
  });

  it('usa identidades locais únicas e estáveis ao mover', () => {
    const hook = setup();
    const [first, second] = sections(hook).map(({ editorId }) => editorId);
    expect(first).not.toBe(second);
    act(() => hook.result.current.moveSection(first, 1));
    expect(sections(hook).map(({ editorId, key }) => [editorId, key])).toEqual([[second, 'b'], [first, 'a']]);
  });

  it('ignora movimentos fora dos limites e não remove a última seção', () => {
    const hook = setup();
    const before = sections(hook);
    act(() => hook.result.current.moveSection(before[0].editorId, -1));
    act(() => hook.result.current.moveSection(before[1].editorId, 1));
    expect(sections(hook)).toBe(before);
    act(() => hook.result.current.removeSection(before[0].editorId));
    act(() => hook.result.current.removeSection(sections(hook)[0].editorId));
    expect(sections(hook)).toHaveLength(1);
  });

  it('insere seção e orientação logo abaixo do item clicado', () => {
    const hook = setup();
    const [first] = sections(hook);
    act(() => hook.result.current.addSection(first.editorId));
    expect(sections(hook).map(({ key }) => key)).toEqual(['a', '', 'b']);
    act(() => hook.result.current.addGuidance(first.editorId, first.guidance[0].editorId));
    expect(sections(hook)[0].guidance.map(({ value }) => value)).toEqual(['g1', '', 'g2']);
    act(() => hook.result.current.addGuidance(sections(hook)[2].editorId));
    expect(sections(hook)[2].guidance).toHaveLength(1);
  });

  it('não remove a última orientação de uma seção', () => {
    const hook = setup();
    const [first] = sections(hook);
    act(() => hook.result.current.removeGuidance(first.editorId, first.guidance[0].editorId));
    act(() => hook.result.current.removeGuidance(first.editorId, sections(hook)[0].guidance[0].editorId));
    expect(sections(hook)[0].guidance.map(({ value }) => value)).toEqual(['g2']);
  });

  it('marca as duas chaves repetidas, mantém os erros no card certo ao mover e limpa o campo editado', () => {
    const hook = setup();
    const [first, second] = sections(hook);
    act(() => hook.result.current.updateSection(second.editorId, { key: 'a', label: '', required: false, prompt: '', guidance: [] }));
    act(() => { hook.result.current.validate(); });
    expect(hook.result.current.errors.sections[second.editorId]).toEqual({
      key: 'Esta chave já está em outra seção.', label: 'Informe o título da seção.',
    });
    act(() => hook.result.current.moveSection(second.editorId, -1));
    expect(hook.result.current.errors.sections[second.editorId]?.label).toBe('Informe o título da seção.');
    act(() => hook.result.current.updateSection(second.editorId, { key: 'a', label: 'Novo', required: false, prompt: '', guidance: [] }));
    expect(hook.result.current.errors.sections[second.editorId]).toEqual({ key: 'Esta chave já está em outra seção.' });
    expect(hook.result.current.errors.sections[first.editorId]).toEqual({ key: 'Esta chave já está em outra seção.' });
  });

  it('gera o payload do contrato sem identidade local, com textos aparados e sem guias vazias', () => {
    const hook = setup();
    const [first] = sections(hook);
    act(() => hook.result.current.setDetails({ template_key: '  projeto  ', name: '  Projeto revisado ' }));
    act(() => hook.result.current.updateGuidance(first.editorId, first.guidance[0].editorId, '   '));
    act(() => hook.result.current.updateSection(first.editorId, { key: ' a ', label: ' A ', required: true, prompt: '  p  ', guidance: [] }));
    let payload: ReturnType<typeof hook.result.current.validate> = null;
    act(() => { payload = hook.result.current.validate(); });
    expect(payload).toEqual({
      template_key: 'projeto',
      name: 'Projeto revisado',
      definition_json: { schema_version: 2, sections: [
        { key: 'a', label: 'A', guidance: ['g2'], prompt: 'p', required: true },
        { key: 'b', label: 'B', guidance: [], prompt: '', required: false },
      ] },
    });
    expect(JSON.stringify(payload)).not.toContain('editorId');
  });

  it('rejeita chaves fora do padrão e acima do tamanho do contrato', () => {
    const hook = setup();
    act(() => hook.result.current.setDetails({ template_key: 'x'.repeat(101), name: 'n'.repeat(256) }));
    act(() => hook.result.current.updateSection(sections(hook)[0].editorId, { key: 'Seção-1', label: 'A', required: true, prompt: '', guidance: [] }));
    act(() => hook.result.current.updateSection(sections(hook)[1].editorId, { key: 'b'.repeat(51), label: 'B', required: true, prompt: '', guidance: [] }));
    let payload: unknown = 'não validado';
    act(() => { payload = hook.result.current.validate(); });
    expect(payload).toBeNull();
    const { details, sections: errors } = hook.result.current.errors;
    expect(details).toEqual({ template_key: 'Use até 100 caracteres.', name: 'Use até 255 caracteres.' });
    expect(errors[sections(hook)[0].editorId]?.key).toBe('Use letras minúsculas, números, underline ou hífen, sem acentos.');
    expect(errors[sections(hook)[1].editorId]?.key).toBe('Use até 50 caracteres.');
  });
});
