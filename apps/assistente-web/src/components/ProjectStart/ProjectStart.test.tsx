import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NiarProvider } from '@niar/ui';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ProjectStart, type ProjectStartProps } from './ProjectStart';
import { PROJECT_START_TEXTS } from '../../pages/Project/Project.steps';

afterEach(cleanup);
function setup(overrides: Partial<ProjectStartProps> = {}) {
  const props: ProjectStartProps = {
    title: '', source: 'blank', text: '', file: null, importing: false,
    texts: PROJECT_START_TEXTS, errors: {},
    onTitleChange: vi.fn(), onTitleBlur: vi.fn(), onSourceChange: vi.fn(), onTextChange: vi.fn(), onTextBlur: vi.fn(),
    onFileChange: vi.fn(), onCancel: vi.fn(), onContinue: vi.fn(), ...overrides,
  };
  render(<NiarProvider><ProjectStart {...props} /></NiarProvider>);
  return props;
}
describe('Início do projeto', () => {
  it('oferece as três origens e o título controlado', async () => {
    const props = setup();
    expect(within(screen.getByRole('tablist', { name: 'Como começar o projeto' })).getAllByRole('tab').map(tab => tab.textContent))
      .toEqual(['Começar do zero', 'Importar texto', 'Importar DOCX']);
    await userEvent.type(screen.getByRole('textbox', { name: /Título do projeto/ }), 'P');
    expect(props.onTitleChange).toHaveBeenCalledWith('P');
    await userEvent.click(screen.getByRole('tab', { name: 'Importar texto' }));
    expect(props.onSourceChange).toHaveBeenCalledWith('text');
  });
  it.each(['blank', 'text', 'docx'] as const)('permite continuar com dados vazios na origem %s', async (source) => {
    const props = setup({ source });
    await userEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    expect(props.onContinue).toHaveBeenCalledOnce();
  });
  it('exibe o texto e o evento de edição recebidos', async () => {
    const props = setup({ source: 'text', text: 'Resumo' });
    const input = screen.getByRole('textbox', { name: 'Texto completo do projeto' });
    expect(input).toHaveValue('Resumo');
    await userEvent.type(input, 'x');
    expect(props.onTextChange).toHaveBeenCalledWith('Resumox');
  });
  it('entrega o arquivo selecionado ao controlador e permite remover', async () => {
    const file = new File(['conteúdo'], 'projeto.docx');
    const props = setup({ source: 'docx' });
    fireEvent.change(screen.getByLabelText('Selecionar arquivo'), { target: { files: [file] } });
    expect(props.onFileChange).toHaveBeenCalledWith(file);
    cleanup();
    const selected = setup({ source: 'docx', file });
    expect(screen.getByText(/arquivo selecionado/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Remover arquivo' }));
    expect(selected.onFileChange).toHaveBeenCalledWith(null);
  });
  it('apresenta loading e erros junto aos campos', () => {
    setup({ importing: true, errors: { title: 'Informe o título.', file: 'Arquivo inválido' }, source: 'docx' });
    expect(screen.getByRole('status')).toHaveTextContent('Importando conteúdo');
    expect(screen.getByRole('button', { name: 'Importando...' })).toBeDisabled();
    expect(screen.getByText('Informe o título.')).toBeInTheDocument();
    expect(screen.getByText('Arquivo inválido')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
  it('cancela pelo rodapé', async () => {
    const props = setup();
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(props.onCancel).toHaveBeenCalledOnce();
  });
});
