import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NiarProvider } from '@niar/ui';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ProjectStart, type ProjectStartProps } from './ProjectStart';

afterEach(cleanup);

function setup(props: Partial<ProjectStartProps> = {}) {
  const handlers = {
    onTitleChange: vi.fn(), onSourceChange: vi.fn(), onTextChange: vi.fn(),
    onFileChange: vi.fn(), onCancel: vi.fn(), onContinue: vi.fn(),
  };
  render(<NiarProvider><ProjectStart title="" source="blank" text="" file={null} {...handlers} {...props} /></NiarProvider>);
  return handlers;
}

const docx = () => new File(['conteudo'], 'projeto.docx', { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });

describe('Início do projeto', () => {
  it('oferece as três origens de conteúdo do Figma', () => {
    setup();
    const tabs = screen.getByRole('tablist', { name: 'Como começar o projeto' });
    expect(within(tabs).getAllByRole('tab').map((tab) => tab.textContent)).toEqual([
      'Começar do zero', 'Importar texto', 'Importar DOCX',
    ]);
    expect(screen.getByRole('textbox', { name: /Título do projeto/ })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Projeto em branco' })).toBeInTheDocument();
  });

  it('mantém o título em estado controlado pelo fluxo', async () => {
    const { onTitleChange } = setup();
    await userEvent.type(screen.getByRole('textbox', { name: /Título do projeto/ }), 'P');
    expect(onTitleChange).toHaveBeenCalledWith('P');
  });

  it('avança direto no projeto em branco, sem bloquear por título vazio', async () => {
    const { onContinue } = setup();
    expect(screen.getByRole('button', { name: 'Continuar' })).toBeEnabled();
    await userEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    expect(onContinue).toHaveBeenCalledOnce();
  });

  it('anuncia o formulário FIAR só quando essa etapa faz parte do projeto', () => {
    setup({ includeForm: true });
    expect(screen.getByText(/preencherá o formulário FIAR antes de avançar/)).toBeInTheDocument();
    cleanup();
    setup();
    expect(screen.getByText('Na próxima etapa, você avançará para a escrita do projeto.')).toBeInTheDocument();
    cleanup();
    setup({ source: 'text', includeForm: true });
    expect(screen.getByText(/Depois da importação, você preencherá o formulário FIAR/)).toBeInTheDocument();
    cleanup();
    setup({ source: 'text' });
    expect(screen.queryByText(/formulário FIAR/)).not.toBeInTheDocument();
  });

  it('troca de origem mantendo o conteúdo já digitado', async () => {
    const { onSourceChange } = setup({ text: 'Resumo colado' });
    await userEvent.click(screen.getByRole('tab', { name: 'Importar texto' }));
    expect(onSourceChange).toHaveBeenCalledWith('text');
    cleanup();
    setup({ source: 'text', text: 'Resumo colado' });
    expect(screen.getByRole('textbox', { name: /Texto completo do projeto/ })).toHaveValue('Resumo colado');
  });

  it('avisa quando o texto está vazio em vez de iniciar a importação', async () => {
    const { onContinue } = setup({ source: 'text' });
    await userEvent.click(screen.getByRole('button', { name: 'Importar e continuar' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Cole o texto do projeto antes de importar.');
    expect(onContinue).not.toHaveBeenCalled();
  });

  it('mostra a importação em andamento e avança sem chamar a API', async () => {
    const fetcher = vi.fn();
    vi.stubGlobal('fetch', fetcher);
    const { onContinue } = setup({ source: 'text', text: 'Texto do projeto importado.' });

    await userEvent.click(screen.getByRole('button', { name: 'Importar e continuar' }));
    expect(screen.getByRole('status')).toHaveTextContent('Importando conteúdo...');
    expect(screen.getByRole('button', { name: 'Importar e continuar' })).toBeDisabled();

    await vi.waitFor(() => expect(onContinue).toHaveBeenCalledOnce());
    expect(fetcher).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it('recusa arquivo fora do formato .docx', () => {
    const { onFileChange } = setup({ source: 'docx' });
    expect(screen.getByRole('heading', { name: 'Importar documento' })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Selecionar arquivo'), {
      target: { files: [new File(['x'], 'projeto.pdf', { type: 'application/pdf' })] },
    });
    expect(screen.getByRole('alert')).toHaveTextContent('Selecione um arquivo no formato .docx.');
    expect(onFileChange).toHaveBeenCalledWith(null);
  });

  it('guarda o arquivo selecionado e permite removê-lo', async () => {
    const { onFileChange } = setup({ source: 'docx' });
    fireEvent.change(screen.getByLabelText('Selecionar arquivo'), { target: { files: [docx()] } });
    expect(onFileChange).toHaveBeenCalledWith(expect.objectContaining({ name: 'projeto.docx' }));

    cleanup();
    const selected = setup({ source: 'docx', file: docx() });
    expect(screen.getByText('projeto.docx')).toBeInTheDocument();
    expect(screen.getByText(/arquivo selecionado, ainda não enviado/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Remover arquivo' }));
    expect(selected.onFileChange).toHaveBeenCalledWith(null);
  });

  it('avisa quando nenhum arquivo foi selecionado', async () => {
    const { onContinue } = setup({ source: 'docx' });
    await userEvent.click(screen.getByRole('button', { name: 'Importar e continuar' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Selecione um arquivo .docx antes de importar.');
    expect(onContinue).not.toHaveBeenCalled();
  });

  it('cancela pelo rodapé da etapa', async () => {
    const { onCancel } = setup();
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(onCancel).toHaveBeenCalledOnce();
  });
});
