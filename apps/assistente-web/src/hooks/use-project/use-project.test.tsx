import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { FIAR_QUESTIONNAIRE } from '../../tests/fixtures/questionnaire.fixture';
import { projectSession } from '../../tests/fixtures/project-api.fixture';
import { useProjectSteps } from '../../pages/Project/Project.steps';
import { useProject } from './use-project';
import { useProjectDataEngineering } from '../use-project-data-engineering/use-project-data-engineering';

describe('useProject', () => {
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
    const { result } = renderHook(() => {
      return useProjectSteps({
        session: null,
        questionnaire: null,
        questionnairePreview: FIAR_QUESTIONNAIRE,
        loading: false,
        saving: false,
        onSaveDraft: vi.fn().mockResolvedValue(projectSession()),
        canRetry: false,
        onRetry: vi.fn(),
        onNavigateToProjects: vi.fn(),
        onNavigateToPlatform: vi.fn(),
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
