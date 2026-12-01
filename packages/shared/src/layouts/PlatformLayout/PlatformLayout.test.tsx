import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NiarProvider } from '@niar/ui';
import { afterEach, expect, it, vi } from 'vitest';
import { PlatformLayout } from './PlatformLayout';
afterEach(cleanup);
it('recebe navegação, conteúdo e ações sem assumir rotas ou autenticação da aplicação', async () => {
  const onItemChange = vi.fn();
  render(<NiarProvider><PlatformLayout background="white" tabs={[{ label: 'Início', value: 'home' }, { label: 'Projetos', value: 'projects' }]} activeItem="home" onItemChange={onItemChange} actions={<button>Sair</button>}><h1>Conteúdo da aplicação</h1></PlatformLayout></NiarProvider>);
  expect(screen.getByRole('main')).toHaveTextContent('Conteúdo da aplicação');
  expect(screen.getByRole('button', { name: 'Sair' })).toBeInTheDocument();
  await userEvent.click(screen.getByRole('tab', { name: 'Projetos' }));
  expect(onItemChange).toHaveBeenCalledWith('projects');
});
