import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NiarProvider } from '@niar/ui';
import { afterEach, expect, it, vi } from 'vitest';
import { PlatformLayout } from './PlatformLayout';
afterEach(cleanup);
it('recebe navegação, conteúdo e ações sem assumir rotas ou autenticação da aplicação', async () => {
  const onItemChange = vi.fn();
  render(<NiarProvider><PlatformLayout background="white" tabs={[{ label: 'Início', value: 'home' }, { label: 'Projetos', value: 'projects' }]} activeItem="home" onItemChange={onItemChange}><PlatformLayout.Actions><button>Sair</button></PlatformLayout.Actions><h1>Conteúdo da aplicação</h1></PlatformLayout></NiarProvider>);
  expect(screen.getByRole('main')).toHaveTextContent('Conteúdo da aplicação');
  expect(screen.getByRole('button', { name: 'Sair' })).toBeInTheDocument();
  expect(screen.getByRole('main')).not.toContainElement(screen.getByRole('button', { name: 'Sair' }));
  await userEvent.click(screen.getByRole('tab', { name: 'Projetos' }));
  expect(onItemChange).toHaveBeenCalledWith('projects');
});

it('permite omitir ações e mantém o conteúdo no main', () => {
  render(<NiarProvider><PlatformLayout><h1>Conteúdo sem ações</h1></PlatformLayout></NiarProvider>);
  expect(screen.getByRole('main')).toHaveTextContent('Conteúdo sem ações');
  expect(document.querySelector('.platform-layout__actions')).not.toBeInTheDocument();
});
