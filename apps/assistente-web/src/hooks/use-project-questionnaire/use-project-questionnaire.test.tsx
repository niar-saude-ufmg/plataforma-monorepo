import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { ProjectQuestionnaireResponse } from '@niar/contracts';
import { FIAR_QUESTIONNAIRE } from '../../tests/fixtures/questionnaire.fixture';
import { projectSession } from '../../tests/fixtures/project-api.fixture';
import { createProjectContext } from '../../tests/fixtures/project-context.fixture';
import { useProjectQuestionnaire } from './use-project-questionnaire';

describe('useProjectQuestionnaire', () => {
  it('hidrata e atualiza as respostas persistidas na sessão, mesmo mantendo o mesmo ID', async () => {
    const questionnaireWithoutControl: ProjectQuestionnaireResponse = {
      ...FIAR_QUESTIONNAIRE,
      definition_json: {
        ...FIAR_QUESTIONNAIRE.definition_json,
        sections: [{ id: 'plain', title: 'Dados', questions: [
          { id: 'response', type: 'text', label: 'Resposta', required: false },
        ] }],
      },
    };
    const firstSection = questionnaireWithoutControl.definition_json.sections[0];
    const firstQuestion = firstSection.questions[0];
    const firstAnswers = {
      questionnaire_id: questionnaireWithoutControl.id,
      sections: { [firstSection.id]: { [firstQuestion.id]: 'Resposta salva no banco' } },
    };
    const firstSession = projectSession({ section_data: { _questionnaire: firstAnswers } });
    let project = createProjectContext({ id: String(firstSession.id), session: firstSession });
    const { result, rerender } = renderHook(() => useProjectQuestionnaire({
      questionnaire: questionnaireWithoutControl,
      project,
      researcher: { fullName: 'Pesquisadora Teste' },
    }));

    await waitFor(() => expect(result.current.props?.answers).toEqual(firstAnswers));

    const updatedAnswers = {
      ...firstAnswers,
      sections: { [firstSection.id]: { [firstQuestion.id]: 'Resposta atualizada no banco' } },
    };
    project = createProjectContext({
      id: String(firstSession.id),
      session: projectSession({ section_data: { _questionnaire: updatedAnswers } }),
    });
    rerender();

    await waitFor(() => expect(result.current.props?.answers).toEqual(updatedAnswers));
  });

  it('gera metadados só para campos existentes e preserva valores alterados pelo usuário', async () => {
    const session = projectSession({
      title: 'Projeto salvo', created_at: '2026-01-02T00:00:00Z', updated_at: '2026-03-04T00:00:00Z',
      section_data: { _questionnaire: { questionnaire_id: FIAR_QUESTIONNAIRE.id, sections: {} } },
    });
    const { result } = renderHook(() => useProjectQuestionnaire({
      questionnaire: FIAR_QUESTIONNAIRE,
      project: createProjectContext({ id: String(session.id), session }),
      researcher: { fullName: 'Pesquisadora Teste', institution: 'UFMG', organizationalUnit: 'Faculdade de Medicina' },
    }));

    await waitFor(() => expect(result.current.props?.answers.sections.controle_documento).toBeDefined());
    const sectionAnswers = result.current.props?.answers.sections.controle_documento;
    expect(sectionAnswers).toEqual({
      controle: {
        controle_nome: 'Projeto salvo',
        controle_abertura: '02/01/2026',
        controle_atualizacao: '04/03/2026',
        controle_autor: 'Pesquisadora Teste',
      },
    });
    const projectSection = FIAR_QUESTIONNAIRE.definition_json.sections.find(({ id }) => id === 'parte_a');
    const identification = projectSection?.questions.find(({ id }) => id === 'a1_identificacao');
    expect(result.current.props?.answers.sections.parte_a).toMatchObject({
      a1_identificacao: {
        a1_nome_projeto: 'Projeto salvo',
        a1_instituicao_equipe: 'UFMG · Faculdade de Medicina',
      },
    });
    expect(identification?.type).toBe('group');

    act(() => result.current.props?.onChange({
      questionnaire_id: FIAR_QUESTIONNAIRE.id,
      sections: { controle_documento: { controle: { ...(sectionAnswers as Record<string, Record<string, string>>).controle, controle_nome: 'Nome editado' } } },
    }));
    expect(result.current.props?.answers.sections.controle_documento).toMatchObject({
      controle: { controle_nome: 'Nome editado' },
    });
  });

  it('controla a subetapa selecionada e persiste sua posição pelo callback recebido', async () => {
    const onSaveDraft = vi.fn().mockResolvedValue(undefined);
    const { result } = renderHook(() => useProjectQuestionnaire({
      questionnaire: FIAR_QUESTIONNAIRE,
      project: createProjectContext({
        onSaveDraft,
      }),
      researcher: { fullName: 'Pesquisadora Teste' },
    }));

    await waitFor(() => expect(result.current.navigation.activeIndex).toBe(0));
    const destination = result.current.navigation.activeIndex + 1;
    await act(async () => { await result.current.navigation.onSelectStep(destination); });

    await waitFor(() => expect(result.current.navigation.activeIndex).toBe(destination));
    expect(onSaveDraft).toHaveBeenCalledWith(
      'questionnaire',
      expect.objectContaining({ _questionnaire: expect.any(Object) }),
    );
  });

  it('envia falhas de persistência ao handler externo', async () => {
    const onError = vi.fn();
    const { result } = renderHook(() => useProjectQuestionnaire({
      questionnaire: FIAR_QUESTIONNAIRE,
      project: createProjectContext({
        onSaveDraft: vi.fn().mockRejectedValue(new Error('Falha ao atualizar rascunho')),
        onError,
      }),
      researcher: { fullName: 'Pesquisadora Teste' },
    }));

    await act(async () => { await result.current.navigation.onSelectStep(1); });
    await waitFor(() => expect(onError).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Falha ao atualizar rascunho' }),
      'Não foi possível salvar o projeto.',
    ));
  });
});
