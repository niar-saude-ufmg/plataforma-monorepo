import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { FIAR_QUESTIONNAIRE } from '../../tests/fixtures/questionnaire.fixture';
import { idleOperation } from '../../types/api.types';
import { projectSession } from '../../tests/fixtures/project-api.fixture';
import { useProjectSteps } from '../../pages/Project/Project.steps';
import { useProject } from './use-project';
import { useProjectDataEngineering } from '../use-project-data-engineering/use-project-data-engineering';

describe('useProject', () => {
  it('mantém acessíveis as etapas já alcançadas ao voltar', async () => {
    const { result } = renderHook(() => useProject({
      steps: [
        { key: 'start', label: 'Início' },
        { key: 'questionnaire', label: 'Formulário FIAR' },
        { key: 'project', label: 'Projeto de pesquisa' },
        { key: 'review', label: 'Revisão' },
      ],
      session: null, loading: false, saving: false, canRetry: false,
      onRetry: vi.fn(), onNavigateToProjects: vi.fn(),
      onSaveDraft: vi.fn().mockResolvedValue(projectSession()),
    }));

    await act(async () => { await result.current.goToStep('questionnaire'); });
    await act(async () => { await result.current.goToStep('project'); });
    expect(result.current.furthestStep).toBe(2);

    await act(async () => { await result.current.goToStep('start'); });
    expect(result.current.activeStep).toBe(0);
    expect(result.current.furthestStep).toBe(2);

    await act(async () => { await result.current.goToStep('project'); });
    expect(result.current.currentStep.key).toBe('project');
    expect(result.current.furthestStep).toBe(2);
  });

  it('navega na engenharia demonstrativa sem criar projeto ou exigir modelo de seções ativo', async () => {
    const onSaveDraft = vi.fn().mockRejectedValue(new Error('Nenhum modelo de seções ativo encontrado'));
    const { result } = renderHook(() => {
      const project = useProject({
        steps: [{ key: 'review', label: 'Revisão' }, { key: 'data_engineering', label: 'Engenharia de dados' }],
        session: null, loading: false, saving: false, canRetry: false,
        onRetry: vi.fn(), onNavigateToProjects: vi.fn(), onSaveDraft,
      });
      return useProjectDataEngineering({ project });
    });
    act(() => result.current.props.selectDataset('hospital'));
    await act(async () => { await result.current.navigation.onNext(); });
    expect(result.current.navigation.activeStep).toBe(1);
    await act(async () => { await result.current.navigation.onSelectStep(3); });
    expect(result.current.navigation.activeStep).toBe(3);
    expect(result.current.props.dataset).toBe('hospital');
    expect(onSaveDraft).not.toHaveBeenCalled();
  });
  it('coordena o formulário FIAR e a etapa de escrita a partir dos dados recebidos', async () => {
    const session = projectSession({
      section_data: { _questionnaire: { questionnaire_id: FIAR_QUESTIONNAIRE.id, sections: {} } },
      section_template: { id: 2, template_key: 'project_doc_sections', version: 2, sections: [
        { key: 'background', label: 'Contexto', guidance: ['Contexto do estudo'], required: true },
        { key: 'research_questions', label: 'Perguntas de pesquisa', guidance: ['Perguntas testáveis'], required: true },
      ] },
    });
    const { result } = renderHook(() => {
      return useProjectSteps({
        session,
        questionnaire: null,
        questionnairePreview: FIAR_QUESTIONNAIRE,
        loading: false,
        saving: false,
        onSaveDraft: vi.fn().mockResolvedValue(projectSession()),
        canRetry: false,
        onRetry: vi.fn(),
        onNavigateToProjects: vi.fn(),
        onNavigateToPlatform: vi.fn(),
        assistantPending: false,
        onSendSectionMessage: vi.fn(),
        onSendGeneralMessage: vi.fn(),
        onGenerateSectionDraft: vi.fn().mockResolvedValue({ content: '', complete: true, missing: [] }),
        qualityOperation: idleOperation(),
        onRunQualityCheck: vi.fn(),
        onRetryQualityCheck: vi.fn(),
        questionnaireResearcher: { fullName: 'Pesquisadora Teste' },
        onImport: vi.fn().mockResolvedValue(undefined),
      });
    });

    await act(async () => { await result.current.project.goToStep('questionnaire'); });
    await waitFor(() => expect(result.current.project.currentStep.key).toBe('questionnaire'));
    expect(result.current.stepViews.questionnaire.content).toBeTruthy();

    await act(async () => { await result.current.project.goToStep('project'); });
    expect(result.current.project.currentStep.key).toBe('project');
    expect(result.current.stepViews.project.content).toBeTruthy();
    expect(result.current.stepViews.project.navigation?.nextLabel).toBe('Próxima seção');
  });
});
