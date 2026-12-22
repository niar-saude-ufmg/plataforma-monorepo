import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import type { QuestionnaireDefinition, UpdateQuestionnaireInput } from '@niar/contracts';
import { Alert, Button, Snackbar } from '@niar/ui';
import {
  QuestionnaireDetails,
  QuestionnaireForm,
  QuestionnaireFormActions,
  QuestionnaireSectionConfiguration,
  QuestionnaireSectionEditor,
  QuestionnaireSectionFields,
  QuestionnaireSectionQuestionsEditor,
  QuestionnaireSectionsTable,
} from '../../components/QuestionnaireForm';
import { QuestionnairePreview } from '../../components/QuestionnairePreview';
import {
  useQuestionnaireForm,
  type QuestionnaireFormMode,
} from '../../hooks/forms/use-questionnaire-form/use-questionnaire-form';
import { useApiError } from '../../hooks/use-api-error/use-api-error';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import {
  createQuestionnaire,
  fetchQuestionnaire,
  updateQuestionnaire,
} from '../../store/questionnaires/questionnaires.api';
import {
  selectQuestionnairesDetail,
  selectQuestionnairesMutation,
  selectQuestionnairesSelected,
} from '../../store/questionnaires/questionnaires.selectors';
import {
  clearQuestionnairesMutation,
  setSelectedQuestionnaire,
} from '../../store/questionnaires/questionnaires.slice';
import './Questionnaire.scss';

const modeTitle: Record<QuestionnaireFormMode, string> = {
  create: 'Cadastrar artefato FIAR',
  edit: 'Editar artefato FIAR',
  copy: 'Criar nova versão do artefato FIAR',
};

const validPositiveId = (value: string | null | undefined) => {
  if (!value) return null;
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
};

export function Questionnaire() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const selected = useAppSelector(selectQuestionnairesSelected);
  const detail = useAppSelector(selectQuestionnairesDetail);
  const mutation = useAppSelector(selectQuestionnairesMutation);
  const editId = validPositiveId(id);
  const sourceId = validPositiveId(searchParams.get('origem'));
  const mode: QuestionnaireFormMode = id !== undefined ? 'edit' : searchParams.has('origem') ? 'copy' : 'create';
  const requestedId = mode === 'edit' ? editId : mode === 'copy' ? sourceId : null;
  const invalidRequestedId = mode !== 'create' && requestedId === null;
  const form = useQuestionnaireForm({ mode });
  const { initialize, initializedFrom } = form;
  const [expandedSections, setExpandedSections] = useState<string[]>([]);
  const busy = mutation.status === 'pending';
  const sourceReady = mode === 'create' || Boolean(requestedId && selected?.id === requestedId && detail.status === 'succeeded');

  useEffect(() => {
    dispatch(clearQuestionnairesMutation());
    if (requestedId) void dispatch(fetchQuestionnaire(requestedId));
    return () => {
      dispatch(clearQuestionnairesMutation());
      dispatch(setSelectedQuestionnaire(null));
    };
  }, [dispatch, requestedId]);

  useEffect(() => {
    if (mode === 'create' && initializedFrom !== 'new') initialize();
    if (requestedId && selected?.id === requestedId && detail.status === 'succeeded' && initializedFrom !== requestedId) {
      initialize(selected);
    }
  }, [detail.status, initialize, initializedFrom, mode, requestedId, selected]);

  const close = () => {
    if (busy) return;
    dispatch(clearQuestionnairesMutation());
    navigate('..');
  };

  const save = async () => {
    if (busy) return;
    const input = form.prepareSubmit();
    if (!input) return;
    const result = mode === 'edit' && requestedId
      ? await dispatch(updateQuestionnaire({
          id: requestedId,
          input: {
            sections: input.sections,
            use_in_project: input.use_in_project,
            information: input.information ?? null,
          } satisfies UpdateQuestionnaireInput,
        }))
      : await dispatch(createQuestionnaire(input));
    if (createQuestionnaire.fulfilled.match(result) || updateQuestionnaire.fulfilled.match(result)) {
      navigate('..');
    }
  };

  const retry = () => { if (requestedId) void dispatch(fetchQuestionnaire(requestedId)); };
  const mutationSnackbar = useApiError(
    mutation.error,
    () => dispatch(clearQuestionnairesMutation()),
    mode === 'edit' ? 'Não foi possível salvar o artefato FIAR.' : 'Não foi possível criar o artefato FIAR.',
  );

  const previewDefinition = useMemo<QuestionnaireDefinition | null>(() => {
    if (!form.editor) return null;
    const needsReferenceContext = Boolean(form.value.use_in_project && form.editor.value.reference);
    const precedingSections = needsReferenceContext
      ? form.value.sections.slice(0, form.editor.originalIndex ?? form.value.sections.length)
      : [];
    return {
      key: form.value.key || 'artefato_fiar',
      title: form.value.title || 'Prévia da seção',
      version: selected?.version ?? 1,
      use_in_project: form.value.use_in_project,
      ...(form.value.information ? { information: form.value.information } : {}),
      sections: [...precedingSections, form.editor.value],
    };
  }, [form.editor, form.value, selected?.version]);

  if (invalidRequestedId) return <section className="questionnaire-page__error" aria-label="Artefato FIAR inválido">
    <Alert severity="error">Artefato FIAR inválido.</Alert>
    <Button variant="outlined" onClick={() => navigate('..')}>Voltar à lista</Button>
  </section>;

  if (mode !== 'create' && detail.status === 'failed') return <section className="questionnaire-page__error">
    <Alert severity="error">{detail.error?.message ?? 'Não foi possível carregar o artefato FIAR.'}</Alert>
    <Button variant="outlined" onClick={retry}>Tentar novamente</Button>
    <Button variant="text" onClick={() => navigate('..')}>Voltar à lista</Button>
  </section>;

  if (!sourceReady) return <p className="questionnaire-page__loading" role="status">Carregando artefato FIAR...</p>;

  if (mode === 'edit' && selected?.publishedAt) return <section className="questionnaire-page__error">
    <Alert severity="warning">Versões publicadas são imutáveis. Crie uma nova versão para alterar este artefato.</Alert>
    <Button variant="outlined" onClick={() => navigate('..')}>Voltar à lista</Button>
  </section>;

  const firstIssue = form.issues[0]?.message;
  return <div className="questionnaire-page">
    <QuestionnaireForm title={modeTitle[mode]}>
      {firstIssue && <Alert severity="error">{firstIssue}</Alert>}
      <QuestionnaireDetails value={{
        key: form.value.key,
        title: form.value.title,
        use_in_project: form.value.use_in_project,
        ...(form.value.information ? { information: form.value.information } : {}),
      }} onChange={form.updateDetails} version={mode === 'edit' ? selected?.version : undefined}
        identificationDisabled={mode !== 'create'} disabled={busy}
        errors={{ key: form.error('key'), title: form.error('title') }} />

      {!form.editor && <>
        <div className="questionnaire-page__section-header">
          <h2>Seções do artefato</h2>
          <Button type="button" variant="contained" size="small" disabled={busy} onClick={form.startSection}>Adicionar seção</Button>
        </div>
        <QuestionnaireSectionsTable sections={form.value.sections} expandedIds={expandedSections}
          disabled={busy} onExpandChange={(sectionId) => setExpandedSections((current) => current.includes(sectionId)
            ? current.filter((item) => item !== sectionId) : [...current, sectionId])}
          onEdit={form.editSection} onRemove={form.removeSection} />
      </>}

      {form.editor && <QuestionnaireSectionEditor
        title={form.editor.originalIndex === null ? 'Adicionar seção' : 'Editar seção'} activeStep={form.editor.step}>
        {form.editor.step === 0 && <QuestionnaireSectionFields
          value={form.editor.value} referenceOptions={form.referenceOptions}
          errors={{
            id: form.error('section.id'), index: form.error('section.index'), title: form.error('section.title'),
            description: form.error('section.description'), reference: form.error('section.reference'),
          }}
          onChange={(fields) => form.updateSection({ ...fields, questions: form.editor!.value.questions })} />}
        {form.editor.step === 1 && <QuestionnaireSectionQuestionsEditor section={form.editor.value}
          onChange={form.updateSection} error={form.error} />}
        {form.editor.step === 2 && <QuestionnaireSectionConfiguration section={form.editor.value}
          onChange={form.updateSection} error={form.error} />}
        {form.editor.step === 3 && previewDefinition && <QuestionnairePreview
          definition={previewDefinition} useInProject={form.value.use_in_project} initialSectionId={form.editor.value.id} />}
        <QuestionnaireFormActions>
          <Button type="button" variant="text" disabled={busy} onClick={form.cancelSection}>Cancelar seção</Button>
          {form.editor.step > 0 && <Button type="button" variant="outlined" disabled={busy} onClick={form.previousStep}>Voltar</Button>}
          {form.editor.step < 3
            ? <Button type="button" variant="contained" disabled={busy} onClick={() => { form.nextStep(); }}>Continuar</Button>
            : <Button type="button" variant="contained" disabled={busy} onClick={() => { form.confirmSection(); }}>Confirmar seção</Button>}
        </QuestionnaireFormActions>
      </QuestionnaireSectionEditor>}

      <QuestionnaireFormActions>
        <Button type="button" variant="outlined" disabled={busy} onClick={close}>Cancelar</Button>
        <Button type="button" variant="contained" disabled={busy} onClick={() => { void save(); }}>
          {busy ? 'Salvando…' : mode === 'edit' ? 'Salvar alterações' : mode === 'copy' ? 'Criar nova versão' : 'Salvar rascunho'}
        </Button>
      </QuestionnaireFormActions>
    </QuestionnaireForm>
    <Snackbar {...mutationSnackbar} />
  </div>;
}

