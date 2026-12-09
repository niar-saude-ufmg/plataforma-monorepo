import { render, screen, cleanup, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { NiarProvider } from '@niar/ui';
import { ProjectSectionItem, ProjectSectionGuidance, ProjectSectionActions } from './index';

afterEach(cleanup);
const callbacks = () => ({ onAdd: vi.fn(), onRemove: vi.fn(), onMoveUp: vi.fn(), onMoveDown: vi.fn() });

describe('ProjectSectionItem', () => {
  it('compõe orientações antes do prompt e ações na lateral sem perder os dados ao editar', async () => {
    const onChange = vi.fn();
    const value = { key: 'context', label: 'Contexto', required: true, prompt: 'Ajude o pesquisador', guidance: ['Explique o contexto'] };
    render(<NiarProvider><ProjectSectionItem sectionNumber={1} value={value} onChange={onChange}>
      <ProjectSectionGuidance rows={[{ editorId: 'stable', value: value.guidance[0] }]} onChange={vi.fn()} onAdd={vi.fn()} onRemove={vi.fn()} />
      <ProjectSectionActions position={0} count={1} {...callbacks()} />
    </ProjectSectionItem></NiarProvider>);
    const region = screen.getByRole('region', { name: 'Seção 1' });
    expect(within(region).getAllByRole('textbox').map((field) => field.getAttribute('value') ?? field.textContent)).toEqual(['context', 'Contexto', 'Explique o contexto', 'Ajude o pesquisador']);
    await userEvent.click(screen.getByRole('checkbox', { name: 'Seção obrigatória' }));
    expect(onChange).toHaveBeenCalledWith({ ...value, required: false });
    const actions = screen.getByRole('button', { name: 'Adicionar seção abaixo da seção 1' }).closest('.project-section-actions');
    expect(actions?.parentElement).toBe(screen.getByRole('textbox', { name: 'Chave da seção' }).closest('.project-section-editor__content')?.parentElement);
  });

  it('exibe somente adicionar quando existe uma seção', async () => {
    const events = callbacks();
    render(<NiarProvider><ProjectSectionActions position={0} count={1} {...events} /></NiarProvider>);
    expect(screen.getAllByRole('button')).toHaveLength(1);
    await userEvent.click(screen.getByRole('button'));
    expect(events.onAdd).toHaveBeenCalledOnce();
  });

  it.each([0, 1, 2])('respeita os limites da posição %s e emite os eventos', async (position) => {
    const events = callbacks();
    render(<NiarProvider><ProjectSectionActions position={position} count={3} {...events} /></NiarProvider>);
    const up = screen.getByRole('button', { name: /para cima/ });
    const down = screen.getByRole('button', { name: /para baixo/ });
    expect(up).toHaveProperty('disabled', position === 0);
    expect(down).toHaveProperty('disabled', position === 2);
    if (position > 0) await userEvent.click(up);
    if (position < 2) await userEvent.click(down);
    await userEvent.click(screen.getByRole('button', { name: /Remover seção/ }));
    expect(events.onMoveUp).toHaveBeenCalledTimes(position === 0 ? 0 : 1);
    expect(events.onMoveDown).toHaveBeenCalledTimes(position === 2 ? 0 : 1);
    expect(events.onRemove).toHaveBeenCalledOnce();
  });

  it('usa a identidade da orientação nos eventos de inserir e remover', async () => {
    const onAdd = vi.fn();
    const onRemove = vi.fn();
    render(<NiarProvider><ProjectSectionGuidance rows={[{ editorId: 'a', value: 'Primeira' }, { editorId: 'b', value: 'Segunda' }]} onChange={vi.fn()} onAdd={onAdd} onRemove={onRemove} /></NiarProvider>);
    await userEvent.click(screen.getByRole('button', { name: 'Adicionar orientação após 1' }));
    await userEvent.click(screen.getByRole('button', { name: 'Remover orientação 2' }));
    expect(onAdd).toHaveBeenCalledWith('a');
    expect(onRemove).toHaveBeenCalledWith('b');
  });
});
