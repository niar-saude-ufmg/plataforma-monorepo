import { useEffect, useState, type ChangeEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { formatQuestionnaireVersion } from '@niar/contracts';
import { ConfirmationDialog } from '@niar/shared';
import { Button, Listing, Snackbar, StatusChip, type TableColumn } from '@niar/ui';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { fetchQuestionnaires, publishQuestionnaire } from '../../store/questionnaires/questionnaires.api';
import { selectQuestionnairesList, selectQuestionnairesMutation } from '../../store/questionnaires/questionnaires.selectors';
import { clearQuestionnairesError, clearQuestionnairesMutation, setQuestionnairesPage, setQuestionnairesPageSize, setSelectedQuestionnaire } from '../../store/questionnaires/questionnaires.slice';
import { useApiError } from '../../hooks/use-api-error/use-api-error';
import type { Questionnaire } from '../../types/questionnaire.types';
import { formatDate } from '../../utils/formatters/date';
import { canEditQuestionnaire, getQuestionnaireProjectUsage, getQuestionnaireStatus } from './Questionnaires.presentation';
import './Questionnaires.scss';

export function Questionnaires() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { items, pagination, filters, page, pageSize, status, error } = useAppSelector(selectQuestionnairesList);
  const mutation = useAppSelector(selectQuestionnairesMutation);
  const [target, setTarget] = useState<Questionnaire | null>(null);
  const publishing = mutation.status === 'pending';
  const failed = status === 'failed';
  const load = () => dispatch(fetchQuestionnaires({ ...filters, page, pageSize }));
  useEffect(() => { void load(); }, [dispatch, filters.key, filters.isActive, filters.useInProject, page, pageSize]);

  const open = (mode: 'new' | 'edit' | 'view' | 'copy', item?: Questionnaire) => {
    dispatch(clearQuestionnairesMutation());
    dispatch(setSelectedQuestionnaire(item ?? null));
    const path = mode === 'view' ? `visualizar/${item?.id}` : mode === 'edit' ? `editar/${item?.id}` : mode === 'copy' ? `novo?origem=${item?.id}` : 'novo';
    navigate(path);
  };
  const confirmPublication = async () => {
    if (!target || publishing) return;
    const result = await dispatch(publishQuestionnaire(target.id));
    if (publishQuestionnaire.fulfilled.match(result)) setTarget(null);
  };
  const errorSnackbar = useApiError(mutation.error ?? error, () => {
    if (mutation.error) dispatch(clearQuestionnairesMutation());
    else dispatch(clearQuestionnairesError());
  }, 'Não foi possível concluir a operação.');
  const columns: readonly TableColumn<Questionnaire>[] = [
    { key: 'title', label: 'Questionário' },
    { key: 'version', label: 'Versão', render: (_, item) => formatQuestionnaireVersion(item.version) },
    { key: 'isActive', label: 'Status', render: (_, item) => <StatusChip {...getQuestionnaireStatus(item)} size="small" /> },
    { key: 'useInProject', label: 'Situação', render: (_, item) => getQuestionnaireProjectUsage(item) },
    { key: 'updatedAt', label: 'Atualizado', render: (_, item) => formatDate(item.updatedAt) },
    { variant: 'actions', label: 'Ações', render: (_, item) => <div className="questionnaires-row-actions">
      <Button variant="outlined" size="small" disabled={publishing} onClick={() => open('view', item)}>Visualizar</Button>
      {canEditQuestionnaire(item) ? <>
        <Button variant="outlined" size="small" disabled={publishing} onClick={() => open('edit', item)}>Editar</Button>
        <Button variant="outlined" size="small" disabled={publishing} onClick={() => { dispatch(clearQuestionnairesMutation()); setTarget(item); }}>Publicar</Button>
      </> : <Button variant="outlined" size="small" disabled={publishing} onClick={() => open('copy', item)}>Nova versão</Button>}
    </div> },
  ];
  const createAction = <Button variant="contained" size="small" disabled={publishing} onClick={() => open('new')}>Novo artefato</Button>;
  return <div className="questionnaires-page">
    <Listing title="Artefatos FIAR" aria-level={2}
      description="Cadastre os modelos FIAR. Cada artefato possui versões e publicação independentes."
      aria-label="Lista de artefatos FIAR" emptyStateAriaLabel="Lista de artefatos FIAR vazia"
      action={createAction} columns={columns} rows={failed ? [] : items} tableSize="small"
      loading={status === 'idle' || status === 'pending'}
      emptyState={failed ? {
        title: 'Não foi possível carregar os artefatos FIAR', description: 'Tente novamente para atualizar a lista.',
        action: <Button variant="outlined" onClick={() => { void load(); }}>Tentar novamente</Button>,
      } : { title: 'Nenhum artefato FIAR cadastrado', description: 'Cadastre o primeiro modelo para começar.', action: createAction }}
      pagination={{
        count: pagination?.totalItems ?? 0, page: page - 1, rowsPerPage: pageSize, rowsPerPageOptions: [5, 10, 20, 50, 100],
        labelRowsPerPage: 'Linhas por página', labelDisplayedRows: ({ from, to, count }) => `${from}–${to} de ${count}`,
        getItemAriaLabel: (type) => ({ first: 'Primeira página', last: 'Última página', next: 'Próxima página', previous: 'Página anterior' })[type],
        onPageChange: (_, next) => dispatch(setQuestionnairesPage(next + 1)),
        onRowsPerPageChange: (event: ChangeEvent<HTMLInputElement>) => dispatch(setQuestionnairesPageSize(Number(event.target.value))),
      }} />
    <ConfirmationDialog open={Boolean(target)} title="Publicar artefato FIAR" ariaLabel="Confirmar publicação do artefato"
      confirmLabel="Publicar" loading={publishing} onClose={() => { setTarget(null); dispatch(clearQuestionnairesMutation()); }} onConfirm={() => { void confirmPublication(); }}>
      Publicar “{target?.title}”, versão {target ? formatQuestionnaireVersion(target.version) : ''}, torna esta versão ativa e impede alterações. As versões substituídas permanecem disponíveis para consulta.
    </ConfirmationDialog>
    <Snackbar {...errorSnackbar} />
  </div>;
}
