import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NiarProvider } from '@niar/ui';
import { afterEach, expect, it, vi } from 'vitest';
import { ProjectReview } from './ProjectReview';

afterEach(cleanup);
it('não oferece revisão de formulário quando essa etapa não faz parte do projeto', () => {
  render(<NiarProvider><ProjectReview /></NiarProvider>);
  expect(screen.queryByRole('button', { name: 'Revisar formulário' })).not.toBeInTheDocument();
});
it('permite retornar ao formulário quando a etapa faz parte do projeto', async () => {
  const onReviewQuestionnaire = vi.fn();
  render(<NiarProvider><ProjectReview onReviewQuestionnaire={onReviewQuestionnaire} /></NiarProvider>);
  await userEvent.click(screen.getByRole('button', { name: 'Revisar formulário' }));
  expect(onReviewQuestionnaire).toHaveBeenCalledOnce();
});
