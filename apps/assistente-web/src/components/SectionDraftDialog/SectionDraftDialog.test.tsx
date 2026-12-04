import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NiarProvider } from '@niar/ui';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SectionDraftDialog, type SectionDraftDialogProps } from './SectionDraftDialog';

afterEach(cleanup);
const defaults = (): SectionDraftDialogProps => ({
  open: true, sectionLabel: 'Contexto', initialContent: 'Sugestão gerada.', onApply: vi.fn(), onCancel: vi.fn(),
});
const View = (props: SectionDraftDialogProps) => <NiarProvider><SectionDraftDialog {...props} /></NiarProvider>;

describe('SectionDraftDialog', () => {
  it('identifica a seção, exibe o alerta permanente e mantém a sugestão editável', () => {
    render(<View {...defaults()} />);
    expect(screen.getByRole('dialog', { name: 'Revisar texto gerado' })).toBeInTheDocument();
    expect(screen.getByText(/Seção: Contexto/)).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Ao aplicar o texto gerado, o conteúdo atual desta seção, caso exista, será substituído.');
    expect(screen.getByRole('textbox', { name: 'Texto gerado' })).toHaveValue('Sugestão gerada.');
    expect(screen.getByRole('textbox', { name: 'Texto gerado' })).toBeEnabled();
    expect(screen.queryByRole('button', { name: 'Fechar' })).not.toBeInTheDocument();
  });

  it('entrega o texto editado somente após Aplicar à seção', async () => {
    const props = defaults();
    render(<View {...props} />);
    const field = screen.getByRole('textbox', { name: 'Texto gerado' });
    await userEvent.clear(field);
    await userEvent.type(field, 'Texto revisado pelo pesquisador.');
    expect(props.onApply).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Aplicar à seção' }));
    expect(props.onApply).toHaveBeenCalledOnce();
    expect(props.onApply).toHaveBeenCalledWith('Texto revisado pelo pesquisador.');
    expect(props.onCancel).not.toHaveBeenCalled();
  });

  it('cancelar descarta a sugestão editada sem aplicar nada à seção', async () => {
    const props = defaults();
    render(<View {...props} />);
    await userEvent.type(screen.getByRole('textbox'), ' Alteração local');
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(props.onCancel).toHaveBeenCalledOnce();
    expect(props.onApply).not.toHaveBeenCalled();
    expect(props.initialContent).toBe('Sugestão gerada.');
  });

  it('não fecha por Escape nem por clique no fundo', async () => {
    const props = defaults();
    render(<View {...props} />);
    await userEvent.keyboard('{Escape}');
    const backdrop = document.querySelector('.MuiBackdrop-root');
    expect(backdrop).not.toBeNull();
    if (backdrop) await userEvent.click(backdrop);
    expect(props.onCancel).not.toHaveBeenCalled();
    expect(props.onApply).not.toHaveBeenCalled();
  });

  it('preserva alterações ao rerenderizar e reinicia a prévia ao reabrir', async () => {
    const props = defaults();
    const view = render(<View {...props} />);
    await userEvent.type(screen.getByRole('textbox'), ' Edição local');
    view.rerender(<View {...props} />);
    expect(screen.getByRole('textbox')).toHaveValue('Sugestão gerada. Edição local');
    view.rerender(<View {...props} open={false} />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    view.rerender(<View {...props} />);
    expect(screen.getByRole('textbox')).toHaveValue('Sugestão gerada.');
  });

  it('não mistura a edição local com uma nova seção ou sugestão recebida', async () => {
    const props = defaults();
    const view = render(<View {...props} />);
    await userEvent.type(screen.getByRole('textbox'), ' Edição local');
    view.rerender(<View {...props} sectionLabel="Objetivos" initialContent="Novo objetivo." />);
    expect(screen.getByRole('textbox')).toHaveValue('Novo objetivo.');
    view.rerender(<View {...props} sectionLabel="Objetivos" initialContent="Objetivo atualizado." />);
    expect(screen.getByRole('textbox')).toHaveValue('Objetivo atualizado.');
  });

  it('bloqueia ações e edição durante a aplicação do texto', async () => {
    const props = defaults();
    render(<View {...props} applying />);
    expect(screen.getByRole('textbox')).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeDisabled();
    const apply = screen.getByRole('button', { name: 'Aplicar à seção' });
    expect(apply).toBeDisabled();
    await userEvent.keyboard('{Escape}');
    expect(props.onApply).not.toHaveBeenCalled();
    expect(props.onCancel).not.toHaveBeenCalled();
  });

  it('não permite substituir a seção por uma sugestão vazia', async () => {
    const props = defaults();
    render(<View {...props} />);
    await userEvent.clear(screen.getByRole('textbox'));
    await userEvent.type(screen.getByRole('textbox'), '   ');
    expect(screen.getByRole('button', { name: 'Aplicar à seção' })).toBeDisabled();
    expect(props.onApply).not.toHaveBeenCalled();
  });
});
