import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { DialogProps } from '@niar/ui';
import { FixedDialog } from './FixedDialog';

vi.mock('@niar/ui', () => ({
  Dialog: ({ open, title, children, actions, showCloseButton, closeOnBackdropClick, disableEscapeKeyDown }: DialogProps) =>
    open ? (
      <div
        role="dialog"
        aria-label={String(title)}
        data-show-close={showCloseButton}
        data-close-backdrop={closeOnBackdropClick}
        data-disable-escape={disableEscapeKeyDown}
      >
        <h2>{title}</h2>
        {children}
        <div data-testid="fixed-dialog-actions">{actions}</div>
      </div>
    ) : null,
}));

afterEach(cleanup);

describe('FixedDialog', () => {
  it('renderiza o conteúdo e as ações quando open é true', () => {
    render(
      <FixedDialog
        open
        title="Teste"
        onClose={vi.fn()}
      >
        Conteúdo interno
        <FixedDialog.Actions><button>Ação</button></FixedDialog.Actions>
      </FixedDialog>,
    );

    expect(screen.getByRole('dialog', { name: 'Teste' })).toBeInTheDocument();
    expect(screen.getByText('Conteúdo interno')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ação' })).toBeInTheDocument();
  });

  it('não renderiza nada quando open é false', () => {
    render(
      <FixedDialog
        open={false}
        title="Teste"
        onClose={vi.fn()}
      >
        Conteúdo interno
        <FixedDialog.Actions><button>Ação</button></FixedDialog.Actions>
      </FixedDialog>,
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('força o fechamento controlado (sem X, sem overlay, sem Escape)', () => {
    render(
      <FixedDialog
        open
        title="Teste"
        onClose={vi.fn()}
      >
        Conteúdo
        <FixedDialog.Actions><button>Ação</button></FixedDialog.Actions>
      </FixedDialog>,
    );

    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveAttribute('data-show-close', 'false');
    expect(dialog).toHaveAttribute('data-close-backdrop', 'false');
    expect(dialog).toHaveAttribute('data-disable-escape', 'true');
  });
});
