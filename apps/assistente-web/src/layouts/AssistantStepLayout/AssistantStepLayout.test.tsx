import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { AssistantStepLayout } from './AssistantStepLayout';

afterEach(cleanup);
it('aceita regiões nomeadas sem configurar conteúdo ou comportamento no layout', () => {
  render(<AssistantStepLayout>
    <AssistantStepLayout.Navigation aria-label="Seções do projeto"><button>Contexto</button></AssistantStepLayout.Navigation>
    <AssistantStepLayout.Content id="editor"><h2>Editor da seção</h2></AssistantStepLayout.Content>
    <AssistantStepLayout.Actions><button>Salvar e continuar</button></AssistantStepLayout.Actions>
    <AssistantStepLayout.Aside><p>Chat da seção</p></AssistantStepLayout.Aside>
  </AssistantStepLayout>);
  expect(screen.getByRole('navigation', { name: 'Seções do projeto' })).toContainElement(screen.getByRole('button', { name: 'Contexto' }));
  expect(screen.getByRole('heading', { name: 'Editor da seção' }).parentElement).toHaveAttribute('id', 'editor');
  const actions = screen.getByRole('button', { name: 'Salvar e continuar' }).parentElement;
  const chat = screen.getByText('Chat da seção').parentElement;
  expect(actions?.parentElement).toBe(chat?.parentElement);
  expect(actions).not.toContainElement(screen.getByText('Chat da seção'));
});
it('permite apenas conteúdo e regiões opcionais condicionais dentro de fragments', () => {
  render(<AssistantStepLayout><>
    <AssistantStepLayout.Content><p>Conteúdo sem navegação</p></AssistantStepLayout.Content>
    {false && <AssistantStepLayout.Aside>Chat oculto</AssistantStepLayout.Aside>}
  </></AssistantStepLayout>);
  expect(screen.getByText('Conteúdo sem navegação')).toBeInTheDocument();
  expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
  expect(screen.queryByText('Chat oculto')).not.toBeInTheDocument();
});
