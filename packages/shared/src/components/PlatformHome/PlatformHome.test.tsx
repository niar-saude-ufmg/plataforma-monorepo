import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { PlatformHome } from './PlatformHome';

afterEach(cleanup);

it('compõe ações por children sem assumir a navegação da aplicação', async () => {
  const onStart = vi.fn();
  render(<PlatformHome title="Assistente de pesquisa" description="Estruture seu projeto." variant="introduction">
    <PlatformHome.Actions><button onClick={onStart}>Iniciar projeto</button></PlatformHome.Actions>
  </PlatformHome>);
  expect(screen.getByRole('heading', { name: 'Assistente de pesquisa', level: 1 })).toBeInTheDocument();
  expect(screen.getByText('Estruture seu projeto.')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Iniciar projeto' }).parentElement).toHaveClass('platform-home__actions');
  await userEvent.click(screen.getByRole('button', { name: 'Iniciar projeto' }));
  expect(onStart).toHaveBeenCalledOnce();
});

it('mantém a apresentação de boas-vindas sem exigir ações', () => {
  render(<PlatformHome title="Boas vindas" description="Acesse a plataforma." />);
  expect(screen.getByRole('region', { name: 'Boas vindas' })).toHaveClass('platform-home--welcome');
  expect(document.querySelector('.platform-home__actions')).not.toBeInTheDocument();
});
