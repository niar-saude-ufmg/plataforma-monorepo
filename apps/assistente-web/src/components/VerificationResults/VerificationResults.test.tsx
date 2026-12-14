import { cleanup, render, screen, within } from '@testing-library/react';
import { NiarProvider } from '@niar/ui';
import { afterEach, expect, it } from 'vitest';
import { VerificationResults } from './VerificationResults';

afterEach(cleanup);
it('distingue os resultados por texto acessível, sem depender apenas de cor', () => {
  render(<NiarProvider><VerificationResults title="Verificação do projeto" items={[
    { id: 'context', title: 'Contexto', status: 'passed' },
    { id: 'methods', title: 'Métodos', status: 'warning', description: 'Detalhe os métodos.' },
    { id: 'script', title: 'Sintaxe', status: 'failed', description: 'Revise a linha 2.' },
  ]} /></NiarProvider>);
  const results = screen.getByRole('region', { name: 'Verificação do projeto' });
  expect(within(results).getAllByRole('listitem')).toHaveLength(3);
  expect(within(results).getByText('Aprovado:')).toBeInTheDocument();
  expect(within(results).getByText('Atenção:')).toBeInTheDocument();
  expect(within(results).getByText('Falha:')).toBeInTheDocument();
  expect(within(results).getByText('Detalhe os métodos.')).toBeInTheDocument();
});

it('permite apresentar o status depois do critério sem depender de cor', () => {
  render(<NiarProvider><VerificationResults title="Critérios técnicos" statusPosition="after" statusLabels={{ passed: 'OK', warning: 'Atenção', failed: 'Falha' }}
    items={[{ id: 'syntax', title: 'Sintaxe', status: 'passed' }]} /></NiarProvider>);
  expect(screen.getByRole('listitem')).toHaveTextContent('Sintaxe · OK');
});
