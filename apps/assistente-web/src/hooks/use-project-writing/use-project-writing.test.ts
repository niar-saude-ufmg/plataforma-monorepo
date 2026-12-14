import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { createProjectContext } from '../../tests/fixtures/project-context.fixture';
import { projectSession } from '../../tests/fixtures/project-api.fixture';
import { useProjectWriting } from './use-project-writing';

const sectionTemplate = { id: 2, template_key: 'research', version: 1, sections: [
  { key: 'background', label: 'Contexto', guidance: ['Contexto do estudo'], required: true },
  { key: 'research_questions', label: 'Perguntas', guidance: ['Perguntas da pesquisa'], required: true },
  { key: 'objectives', label: 'Objetivos', guidance: ['Objetivos do estudo'], required: true },
  { key: 'data_sources', label: 'Fontes de Dados', guidance: ['Fontes utilizadas'], required: true },
] };

describe('useProjectWriting', () => {
  const writingOptions = {
    assistantPending: false,
    onSendSectionMessage: vi.fn().mockResolvedValue({ id: 'section-message', role: 'assistant', content: 'Resposta', created_at: '' }),
    onSendGeneralMessage: vi.fn().mockResolvedValue({ id: 'general-message', role: 'assistant', content: 'Resposta', created_at: '' }),
    onGenerateSectionDraft: vi.fn().mockResolvedValue({ content: '', complete: true, missing: [] }),
  };

  it('controla a seção e seus valores sem conexão com store ou API', async () => {
    const onSaveDraft = vi.fn().mockResolvedValue(undefined);
    const session = projectSession({
      id: 14,
      section_data: { background: 'Texto vindo da sessão', _current_section: 'research_questions' },
      section_template: sectionTemplate,
    });
    const { result } = renderHook(() => useProjectWriting({
      project: createProjectContext({ id: String(session.id), session, onSaveDraft }),
      ...writingOptions,
    }));

    expect(result.current.props.preview.activeSectionKey).toBe('research_questions');
    expect(result.current.props.preview.values.background).toBe('Texto vindo da sessão');
    expect(result.current.props.preview.sections.map(({ key }) => key)).toEqual(sectionTemplate.sections.map(({ key }) => key));
    await act(async () => {
      await result.current.navigation.onSelectStep(2);
      result.current.props.onChangeSection('objectives', 'Objetivo principal');
    });

    await waitFor(() => expect(result.current.props.preview.activeSectionKey).toBe('objectives'));
    expect(result.current.props.preview.values.objectives).toBe('Objetivo principal');
    expect(result.current.navigation.next?.label).toBe('Fontes de Dados');
    expect(onSaveDraft).toHaveBeenCalledWith('project', {
      _current_section: 'objectives',
      background: 'Texto vindo da sessão',
      research_questions: '',
      objectives: '',
      data_sources: '',
    });
  });

  it('salva antes de voltar e avançar entre seções e etapas principais', async () => {
    const onSaveDraft = vi.fn().mockResolvedValue(undefined);
    const onGoToReview = vi.fn().mockResolvedValue(undefined);
    const onGoToPreviousStep = vi.fn();
    const session = projectSession({ section_template: sectionTemplate });
    const { result } = renderHook(() => useProjectWriting({
      project: createProjectContext({ id: String(session.id), session, onSaveDraft, goToStep: onGoToReview, onActivateStep: onGoToPreviousStep }),
      ...writingOptions,
    }));

    act(() => result.current.navigation.onBack());
    await waitFor(() => expect(onGoToPreviousStep).toHaveBeenCalledOnce());
    expect(onSaveDraft).toHaveBeenCalledWith('start', {
      _current_section: 'background',
      background: '',
      research_questions: '',
      objectives: '',
      data_sources: '',
    });

    act(() => result.current.navigation.onNext());
    await waitFor(() => expect(result.current.props.preview.activeSectionKey).toBe('research_questions'));
    expect(onSaveDraft).toHaveBeenLastCalledWith('project', {
      _current_section: 'research_questions',
      background: '',
      research_questions: '',
      objectives: '',
      data_sources: '',
    });
  });
});
