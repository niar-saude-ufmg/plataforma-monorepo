import type { CreateQuestionnaireInput, UpdateQuestionnaireInput } from '@niar/contracts';
import { createAsyncThunk } from '@reduxjs/toolkit';
import { listQuestionnaires, getQuestionnaire, createQuestionnaire as createRequest, updateQuestionnaire as updateRequest, publishQuestionnaire as publishRequest } from '../../services/questionnaires/questionnaires.service';
import type { Questionnaire, QuestionnaireApiError, QuestionnaireListParams, QuestionnaireListResponse } from '../../types/questionnaire.types';
import type { QuestionnairesState } from './questionnaires.slice';

type ThunkConfig = { rejectValue: QuestionnaireApiError; state: { questionnaires: QuestionnairesState } };
const toApiError = (error: unknown): QuestionnaireApiError => typeof error === 'object' && error !== null && 'message' in error && typeof error.message === 'string'
  ? error as QuestionnaireApiError : { message: 'Não foi possível concluir a operação.' };

export const fetchQuestionnaires = createAsyncThunk<QuestionnaireListResponse, QuestionnaireListParams | undefined, ThunkConfig>(
  'questionnaires/fetchQuestionnaires', async (params, { rejectWithValue }) => {
    try { return await listQuestionnaires(params); } catch (error) { return rejectWithValue(toApiError(error)); }
  },
);

export const publishQuestionnaire = createAsyncThunk<Questionnaire, number, ThunkConfig>(
  'questionnaires/publishQuestionnaire', async (id, { rejectWithValue, dispatch, getState }) => {
    try {
      const result = await publishRequest(id);
      const { filters, page, pageSize } = getState().questionnaires.list;
      // A publicação pode desativar outras versões; recarregar a página inteira.
      await dispatch(fetchQuestionnaires({ ...filters, page, pageSize }));
      return result;
    } catch (error) { return rejectWithValue(toApiError(error)); }
  }, {
    condition: (_, { getState }) => getState().questionnaires.mutation.status !== 'pending',
  },
);

export const fetchQuestionnaire = createAsyncThunk<Questionnaire, number, ThunkConfig>(
  'questionnaires/fetchQuestionnaire', async (id, { rejectWithValue }) => {
    try { return await getQuestionnaire(id); } catch (error) { return rejectWithValue(toApiError(error)); }
  },
);

export const createQuestionnaire = createAsyncThunk<Questionnaire, CreateQuestionnaireInput, ThunkConfig>(
  'questionnaires/createQuestionnaire', async (input, { rejectWithValue, dispatch, getState }) => {
    try {
      const result = await createRequest(input);
      const { filters, page, pageSize } = getState().questionnaires.list;
      await dispatch(fetchQuestionnaires({ ...filters, page, pageSize }));
      return result;
    } catch (error) { return rejectWithValue(toApiError(error)); }
  }, { condition: (_, { getState }) => getState().questionnaires.mutation.status !== 'pending' },
);

export const updateQuestionnaire = createAsyncThunk<Questionnaire, { id: number; input: UpdateQuestionnaireInput }, ThunkConfig>(
  'questionnaires/updateQuestionnaire', async ({ id, input }, { rejectWithValue, dispatch, getState }) => {
    try {
      const result = await updateRequest(id, input);
      const { filters, page, pageSize } = getState().questionnaires.list;
      await dispatch(fetchQuestionnaires({ ...filters, page, pageSize }));
      return result;
    } catch (error) { return rejectWithValue(toApiError(error)); }
  }, { condition: (_, { getState }) => getState().questionnaires.mutation.status !== 'pending' },
);
