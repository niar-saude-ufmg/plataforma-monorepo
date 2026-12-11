import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { FIAR_QUESTIONNAIRE } from '../../tests/fixtures/questionnaire.fixture';
import { projectSession } from '../../tests/fixtures/project-api.fixture';
import { useProjectSteps } from '../../pages/Project/Project.steps';

describe('useProject', () => {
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
