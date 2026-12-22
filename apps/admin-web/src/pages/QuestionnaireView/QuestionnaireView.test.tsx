import { configureStore } from '@reduxjs/toolkit';
import { NiarProvider } from '@niar/ui';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildQuestionnaire } from '../../test-utils/questionnaire';

const service = vi.hoisted(() => ({ getQuestionnaire: vi.fn() }));
vi.mock('../../services/questionnaires/questionnaires.service', () => service);
import reducer from '../../store/questionnaires/questionnaires.slice';
import { QuestionnaireView } from './QuestionnaireView';

function show(id: string) {
  const store = configureStore({ reducer: { questionnaires: reducer } });
  render(<NiarProvider><Provider store={store}><MemoryRouter initialEntries={[`/artefatos-fiar/visualizar/${id}`]}><Routes>
    <Route path="/artefatos-fiar">
      <Route path="visualizar/:id" element={<QuestionnaireView />} />
      <Route index element={<p>Lista</p>} />
    </Route>
  </Routes></MemoryRouter></Provider></NiarProvider>);
}

afterEach(cleanup);
beforeEach(() => vi.resetAllMocks());

describe('QuestionnaireView', () => {
  it.each([true, false])('carrega a URL direta e mostra a prévia adequada', async (useInProject) => {
    service.getQuestionnaire.mockResolvedValue(buildQuestionnaire({ id: 12, useInProject }));
    show('12');
    if (useInProject) {
      expect(await screen.findByRole('heading', { name: 'Entrada publicada' })).toBeInTheDocument();
      expect(screen.getByText('Esta é uma prévia do questionário. As respostas não são salvas.')).toBeInTheDocument();
    } else {
      expect(await screen.findByRole('heading', { name: 'Entrada publicada — versão 1.0' })).toBeInTheDocument();
      expect(screen.queryByText('Esta é uma prévia do questionário. As respostas não são salvas.')).not.toBeInTheDocument();
    }
    expect(service.getQuestionnaire).toHaveBeenCalledWith(12);
  });

  it('mostra erro e permite tentar novamente', async () => {
    service.getQuestionnaire.mockRejectedValueOnce({ message: 'Artefato indisponível' }).mockResolvedValueOnce(buildQuestionnaire());
    show('1');
    expect(await screen.findByRole('alert')).toHaveTextContent('Artefato indisponível');
    await userEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(await screen.findByRole('heading', { name: 'Entrada publicada' })).toBeInTheDocument();
    expect(service.getQuestionnaire).toHaveBeenCalledTimes(2);
  });

  it('rejeita ID inválido sem consultar a API', async () => {
    show('abc');
    expect(screen.getByText('Artefato FIAR inválido.')).toBeInTheDocument();
    expect(service.getQuestionnaire).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Voltar à lista' }));
    await waitFor(() => expect(screen.getByText('Lista')).toBeInTheDocument());
  });
});
