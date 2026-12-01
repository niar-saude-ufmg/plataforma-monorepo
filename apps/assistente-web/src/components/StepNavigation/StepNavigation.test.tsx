import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NiarProvider } from '@niar/ui';
import { afterEach, expect, it, vi } from 'vitest';
import { StepNavigation } from './StepNavigation';

afterEach(cleanup);
it('reutiliza a navegação e chama as ações fornecidas pela etapa', async () => {
  const onBack = vi.fn(); const onNext = vi.fn(); const onSaveAndExit = vi.fn();
  render(<NiarProvider><StepNavigation onBack={onBack} onNext={onNext} onSaveAndExit={onSaveAndExit} nextLabel="Próximo item" nextDescription="Próximo item: A2. Objetivo" /></NiarProvider>);
  expect(screen.getByText('Próximo item: A2. Objetivo')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Voltar' }));
  await userEvent.click(screen.getByRole('button', { name: 'Salvar e sair' }));
  await userEvent.click(screen.getByRole('button', { name: 'Próximo item' }));
  expect(onBack).toHaveBeenCalledOnce(); expect(onNext).toHaveBeenCalledOnce(); expect(onSaveAndExit).toHaveBeenCalledOnce();
});
it('omite salvar e sair na última etapa e bloqueia ações durante o salvamento', () => {
  render(<NiarProvider><StepNavigation disabled onBack={vi.fn()} onNext={vi.fn()} nextLabel="Salvar e continuar" /></NiarProvider>);
  expect(screen.queryByRole('button', { name: 'Salvar e sair' })).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Salvar e continuar' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Voltar' })).toBeDisabled();
});

it('permite sair sem salvar e personaliza o retorno ao script', async () => {
  const onExit = vi.fn();
  render(<NiarProvider><StepNavigation onBack={vi.fn()} onNext={vi.fn()} onExit={onExit} backLabel="Voltar ao script" nextLabel="Enviar para avaliação" /></NiarProvider>);
  expect(screen.getByRole('button', { name: 'Voltar ao script' })).toBeEnabled();
  await userEvent.click(screen.getByRole('button', { name: 'Sair' }));
  expect(onExit).toHaveBeenCalledOnce();
  expect(screen.queryByRole('button', { name: 'Salvar e sair' })).not.toBeInTheDocument();
});
