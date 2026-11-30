import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NiarProvider } from '@niar/ui';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ConfirmationDialog } from './ConfirmationDialog';

afterEach(cleanup);
describe('ConfirmationDialog', () => {
  it('confirma ou cancela com as ações do DS', async () => {
    const onClose = vi.fn(); const onConfirm = vi.fn();
    render(<NiarProvider><ConfirmationDialog open title="Restaurar versão?" confirmLabel="Restaurar" type="danger" onClose={onClose} onConfirm={onConfirm}>As mudanças atuais serão substituídas.</ConfirmationDialog></NiarProvider>);
    expect(screen.getByRole('dialog')).toHaveTextContent('As mudanças atuais serão substituídas.');
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(onClose).toHaveBeenCalledOnce();
    await userEvent.click(screen.getByRole('button', { name: 'Restaurar' }));
    expect(onConfirm).toHaveBeenCalledOnce();
  });
  it('bloqueia escape, cancelamento e confirmação enquanto processa', async () => {
    const onClose = vi.fn(); const onConfirm = vi.fn();
    render(<NiarProvider><ConfirmationDialog open loading title="Processando" confirmLabel="Salvar" onClose={onClose} onConfirm={onConfirm}>Aguarde.</ConfirmationDialog></NiarProvider>);
    expect(screen.getByRole('button', { name: 'Salvar' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Fechar' })).not.toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    expect(onClose).not.toHaveBeenCalled(); expect(onConfirm).not.toHaveBeenCalled();
  });
});
