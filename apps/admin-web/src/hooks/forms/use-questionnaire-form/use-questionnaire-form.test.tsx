import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useQuestionnaireForm } from './use-questionnaire-form';
import { normalizeQuestionnaire, validateQuestionnaire } from './use-questionnaire-form.validators';

describe('useQuestionnaireForm', () => {
  it('mantém a seção local nas quatro etapas e gera o payload completo sem versão', () => {
    const { result } = renderHook(() => useQuestionnaireForm({ mode: 'create' }));
    act(() => result.current.updateDetails({ key: 'fiar_demo', title: 'FIAR Demo', use_in_project: true }));
    act(() => result.current.startSection());
    act(() => result.current.updateSection({
      id: 'identificacao',
      title: 'Identificação',
      questions: [{ id: 'objetivo', type: 'textarea', label: 'Qual é o objetivo?', required: true }],
    }));
    act(() => { expect(result.current.nextStep()).toBe(true); });
    act(() => { expect(result.current.nextStep()).toBe(true); });
    act(() => { expect(result.current.nextStep()).toBe(true); });
    expect(result.current.editor?.step).toBe(3);
    act(() => { expect(result.current.confirmSection()).toBe(true); });
    let payload: ReturnType<typeof result.current.prepareSubmit> = null;
    act(() => { payload = result.current.prepareSubmit(); });
    expect(payload).toEqual({
      key: 'fiar_demo',
      title: 'FIAR Demo',
      use_in_project: true,
      sections: [{
        id: 'identificacao', title: 'Identificação',
        questions: [{ id: 'objetivo', type: 'textarea', label: 'Qual é o objetivo?', required: true }],
      }],
    });
    expect(payload).not.toHaveProperty('version');
  });

  it('não remove uma tabela usada como referência por outra seção', () => {
    const { result } = renderHook(() => useQuestionnaireForm({ mode: 'create' }));
    act(() => result.current.setValue({
      key: 'fiar_demo', title: 'FIAR Demo', sections: [
        { id: 'origem', title: 'Origem', questions: [{ id: 'pessoas', type: 'table', label: 'Pessoas', columns: [
          { id: 'id', label: 'ID', type: 'text' }, { id: 'nome', label: 'Nome', type: 'text' },
        ], reference: { id_column: 'id', value_column: 'nome' } }] },
        { id: 'detalhes', title: 'Detalhes', reference: { table_id: 'pessoas' }, questions: [
          { id: 'observacao', type: 'textarea', label: 'Observação', required: false },
        ] },
      ],
    }));
    act(() => { expect(result.current.removeSection('origem')).toBe(false); });
    expect(result.current.value.sections).toHaveLength(2);
    expect(result.current.error('sections')).toContain('fornece uma tabela');
  });

  it('remove a informação geral quando ela é desmarcada', () => {
    const { result } = renderHook(() => useQuestionnaireForm({ mode: 'create' }));
    act(() => result.current.setValue({
      key: 'fiar_demo', title: 'FIAR Demo', sections: [],
      information: { severity: 'info', content: 'Orientação antiga' },
    }));
    act(() => result.current.updateDetails({ key: 'fiar_demo', title: 'FIAR Demo', use_in_project: false }));
    expect(result.current.value).not.toHaveProperty('information');
  });
});

describe('validação e normalização do artefato FIAR', () => {
  it('aceita simples, grupo, tabela, alternativas e referência e remove opcionais vazios', () => {
    const value = normalizeQuestionnaire({
      key: ' fiar_completo ', title: ' FIAR completo ', use_in_project: false,
      information: { severity: 'info', content: ' Orientação geral ', title: ' ' },
      sections: [
        { id: ' origem ', title: ' Origem ', index: '', questions: [
          { id: ' escolha ', type: 'radio', label: ' Escolha ', required: true, options: [
            { id: ' sim ', value: ' Sim ' }, { id: ' nao ', value: ' Não ' },
          ] },
          { id: ' pessoas ', type: 'table', label: ' Pessoas ', columns: [
            { id: ' codigo ', label: ' Código ', type: 'text' }, { id: ' nome ', label: ' Nome ', type: 'text' },
          ], reference: { id_column: 'codigo', value_column: 'nome' } },
          { id: ' grupo ', type: 'group', fields: [{ id: ' detalhe ', type: 'text', label: ' Detalhe ' }] },
        ] },
        { id: ' repetida ', title: ' Repetida ', reference: { table_id: 'pessoas' }, questions: [
          { id: ' nota ', type: 'textarea', label: ' Nota ', required: false },
        ] },
      ],
    });
    expect(validateQuestionnaire(value)).toEqual([]);
    expect(value).not.toHaveProperty('version');
    expect(value.information).toEqual({ severity: 'info', content: 'Orientação geral' });
    expect(value.sections[0]).not.toHaveProperty('index');
  });

  it('rejeita IDs duplicados, alternativas incompletas e referência inválida', () => {
    const issues = validateQuestionnaire({
      key: 'fiar', title: 'FIAR', sections: [{ id: 'secao', title: 'Seção', reference: { table_id: 'ausente' }, questions: [
        { id: 'duplicado', type: 'radio', label: 'Escolha', required: true, options: [{ id: 'a', value: 'A' }] },
        { id: 'duplicado', type: 'text', label: 'Texto', required: false },
      ] }],
    });
    expect(issues.map(({ message }) => message)).toEqual(expect.arrayContaining([
      'Cadastre pelo menos duas alternativas.',
      'Os IDs de questões, grupos e tabelas devem ser únicos no artefato.',
      'A referência deve apontar para uma tabela disponibilizada em uma seção anterior não referenciada.',
    ]));
  });

  it('valida os limites de texto definidos pela API', () => {
    const issues = validateQuestionnaire({
      key: 'fiar', title: 'FIAR', sections: [{ id: 'secao', index: 'A'.repeat(101), title: 'Seção', questions: [
        { id: 'escolha', type: 'radio', label: 'Escolha', required: true, options: [
          { id: 'a', value: 'A'.repeat(256) }, { id: 'b', value: 'B' },
        ] },
        { id: 'tabela', type: 'table', label: 'Tabela', columns: [
          { id: 'coluna', label: 'C'.repeat(256), type: 'text' },
        ] },
      ] }],
    });
    expect(issues).toEqual(expect.arrayContaining([
      { path: 'sections.0.index', message: 'Use até 100 caracteres.' },
      { path: 'sections.0.questions.0.options.0.value', message: 'Use até 255 caracteres.' },
      { path: 'sections.0.questions.1.columns.0.label', message: 'Use até 255 caracteres.' },
    ]));
  });
});

