import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NiarProvider } from '@niar/ui';
import type { QuestionnaireDefinition } from '@niar/contracts';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ProjectReview, type ProjectReviewProps } from './ProjectReview';

afterEach(cleanup);

const definition: QuestionnaireDefinition = {
  key: 'entrada', version: 1, title: 'Formulário de entrada', sections: [
    { id: 'identification', title: 'Identificação', questions: [] },
    { id: 'risks', title: 'Riscos', questions: [] },
  ],
};

function setup(props: Partial<ProjectReviewProps> = {}) {
  render(<NiarProvider><ProjectReview {...props} /></NiarProvider>);
}

describe('Revisão do projeto', () => {
  it('não oferece revisão de formulário quando essa etapa não faz parte do projeto', () => {
    setup();
    expect(screen.queryByRole('button', { name: 'Revisar formulário' })).not.toBeInTheDocument();
    expect(screen.queryByText('Formulário FIAR')).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Completude do formulário' })).not.toBeInTheDocument();
  });

  it('permite retornar ao formulário quando a etapa faz parte do projeto', async () => {
    const onReviewQuestionnaire = vi.fn();
    setup({ onReviewQuestionnaire });
    await userEvent.click(screen.getByRole('button', { name: 'Revisar formulário' }));
    expect(onReviewQuestionnaire).toHaveBeenCalledOnce();
  });

  it('lista as seções sem resposta em um único aviso, não um alerta por item', () => {
    setup({
      onReviewQuestionnaire: vi.fn(),
      questionnaire: { definition, answers: { questionnaire_id: 12, sections: { identification: { purpose: 'Texto' } } } },
    });
    const alerts = screen.getAllByRole('alert');
    expect(alerts).toHaveLength(2);
    expect(alerts[0]).toHaveTextContent('Seções sem resposta: Riscos.');
  });

  it('não conta como respondida a seção que só tem linha de tabela vazia', () => {
    setup({
      onReviewQuestionnaire: vi.fn(),
      questionnaire: {
        definition,
        answers: { questionnaire_id: 12, sections: { identification: { tabela: [{ id: 'linha', values: { coluna: '' }, selected: false }] } } },
      },
    });
    expect(screen.getAllByRole('alert')[0]).toHaveTextContent('Seções sem resposta: Identificação; Riscos.');
  });

  it('volta para a etapa do projeto', async () => {
    const onReviewProject = vi.fn();
    setup({ onReviewProject });
    await userEvent.click(screen.getByRole('button', { name: 'Revisar projeto' }));
    expect(onReviewProject).toHaveBeenCalledOnce();
  });

  it('executa a lista de verificação e apresenta os critérios em uma única lista', async () => {
    const fetcher = vi.fn();
    vi.stubGlobal('fetch', fetcher);
    setup({ hasProjectContent: true });

    await userEvent.click(screen.getByRole('button', { name: 'Executar lista de verificação' }));
    expect(screen.getByRole('status')).toHaveTextContent('Verificando o projeto...');
    expect(screen.getByRole('button', { name: 'Executando lista...' })).toBeDisabled();

    const results = await screen.findByRole('region', { name: 'Resultado da verificação' });
    expect(within(results).getAllByRole('listitem').length).toBeGreaterThan(1);
    expect(within(results).getAllByText('Atendido:').length).toBeGreaterThan(0);
    expect(within(results).getAllByText('Pendente:').length).toBeGreaterThan(0);
    expect(screen.getByText('2 critérios atendidos · 2 pendentes')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Executar novamente' })).toBeInTheDocument();
    expect(fetcher).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it('mostra o erro geral e oferece tentar novamente sem conteúdo no projeto', async () => {
    setup({ hasProjectContent: false });
    await userEvent.click(screen.getByRole('button', { name: 'Executar lista de verificação' }));

    expect(screen.getByText('Não foi possível executar a verificação.')).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Resultado da verificação' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(screen.getByText('Não foi possível executar a verificação.')).toBeInTheDocument();
  });

  it('não é um editor: não oferece salvar', () => {
    setup({ onReviewQuestionnaire: vi.fn(), onReviewProject: vi.fn() });
    expect(screen.queryByRole('button', { name: /Salvar/ })).not.toBeInTheDocument();
  });
});
