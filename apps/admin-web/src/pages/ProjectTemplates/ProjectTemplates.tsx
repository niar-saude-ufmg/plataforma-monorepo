import { useEffect, useState, type ChangeEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ConfirmationDialog } from '@niar/shared';
import { Button, Listing, Snackbar, StatusChip, type TableColumn } from '@niar/ui';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { fetchProjectTemplates, publishProjectTemplate } from '../../store/project-templates/project-templates.api';
import { selectProjectTemplatesList, selectProjectTemplatesMutation } from '../../store/project-templates/project-templates.selectors';
import { clearProjectTemplatesError, clearProjectTemplatesMutation, setProjectTemplatesPage, setProjectTemplatesPageSize, setSelectedProjectTemplate } from '../../store/project-templates/project-templates.slice';
import { useApiError } from '../../hooks/use-api-error/use-api-error';
import type { ProjectTemplate } from '../../types/project-template.types';
import { formatDate } from '../../utils/formatters/date';
import { canEditProjectTemplate, getProjectTemplateStatus } from './ProjectTemplates.presentation';
import './ProjectTemplates.scss';

export function ProjectTemplates() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { items, pagination, filters, page, pageSize, status, error } = useAppSelector(selectProjectTemplatesList);
  const mutation = useAppSelector(selectProjectTemplatesMutation);
  const [target, setTarget] = useState<ProjectTemplate | null>(null);
  const publishing = mutation.status === 'pending';
  const failed = status === 'failed';
  const load = () => dispatch(fetchProjectTemplates({ ...filters, page, pageSize }));
  useEffect(() => { void load(); }, [dispatch, filters.templateKey, filters.isActive, page, pageSize]);

  const open = (mode: 'new' | 'edit' | 'view' | 'copy', item?: ProjectTemplate) => {
    dispatch(clearProjectTemplatesMutation());
    dispatch(setSelectedProjectTemplate(item ?? null));
    const path = mode === 'view' ? `visualizar/${item?.id}` : mode === 'edit' ? `editar/${item?.id}` : mode === 'copy' ? `novo?origem=${item?.id}` : 'novo';
    navigate(path);
  };
  const confirmPublication = async () => {
    if (!target || publishing) return;
    const result = await dispatch(publishProjectTemplate(target.id));
    if (publishProjectTemplate.fulfilled.match(result)) setTarget(null);
  };
  const errorSnackbar = useApiError(mutation.error ?? error, () => {
    if (mutation.error) dispatch(clearProjectTemplatesMutation());
    else dispatch(clearProjectTemplatesError());
  }, 'Não foi possível concluir a operação.');
  const saved = mutation.status === 'succeeded' && (mutation.operation === 'create' || mutation.operation === 'update');
  const savedSnackbar = { ...errorSnackbar, open: saved, severity: 'success' as const,
    message: mutation.operation === 'update' ? 'Template atualizado com sucesso.' : 'Template salvo com sucesso.',
    onClose: () => dispatch(clearProjectTemplatesMutation()) };
  const columns: readonly TableColumn<ProjectTemplate>[] = [
    { key: 'name', label: 'Template' },
    { key: 'version', label: 'Versão', render: (_, item) => String(item.version) },
    { key: 'isActive', label: 'Status', render: (_, item) => <StatusChip {...getProjectTemplateStatus(item)} size="small" /> },
    { key: 'updatedAt', label: 'Atualizado', render: (_, item) => formatDate(item.updatedAt) },
    { variant: 'actions', label: 'Ações', render: (_, item) => <div className="project-templates-row-actions">
      <Button variant="outlined" size="small" disabled={publishing} onClick={() => open('view', item)}>Visualizar</Button>
      {canEditProjectTemplate(item) ? <>
        <Button variant="outlined" size="small" disabled={publishing} onClick={() => open('edit', item)}>Editar</Button>
        <Button variant="outlined" size="small" disabled={publishing} onClick={() => { dispatch(clearProjectTemplatesMutation()); setTarget(item); }}>Publicar</Button>
      </> : <Button variant="outlined" size="small" disabled={publishing} onClick={() => open('copy', item)}>Nova versão</Button>}
    </div> },
  ];
  const createAction = <Button variant="contained" size="small" disabled={publishing} onClick={() => open('new')}>Novo template</Button>;
  return <div className="project-templates-page">
    <Listing title="Templates de projeto" aria-level={2}
      description="Defina as seções dos novos projetos. Apenas um template pode estar ativo por vez."
      aria-label="Lista de templates de projeto" emptyStateAriaLabel="Lista de templates de projeto vazia"
      action={createAction} columns={columns} rows={failed ? [] : items} tableSize="small"
      loading={status === 'idle' || status === 'pending'}
      emptyState={failed ? {
        title: 'Não foi possível carregar os templates de projeto', description: 'Tente novamente para atualizar a lista.',
        action: <Button variant="outlined" onClick={() => { void load(); }}>Tentar novamente</Button>,
      } : { title: 'Nenhum template de projeto cadastrado', description: 'Cadastre o primeiro modelo para começar.', action: createAction }}
      pagination={{
        count: pagination?.totalItems ?? 0, page: page - 1, rowsPerPage: pageSize, rowsPerPageOptions: [5, 10, 20, 50, 100],
        labelRowsPerPage: 'Linhas por página', labelDisplayedRows: ({ from, to, count }) => `${from}–${to} de ${count}`,
        getItemAriaLabel: (type) => ({ first: 'Primeira página', last: 'Última página', next: 'Próxima página', previous: 'Página anterior' })[type],
        onPageChange: (_, next) => dispatch(setProjectTemplatesPage(next + 1)),
        onRowsPerPageChange: (event: ChangeEvent<HTMLInputElement>) => dispatch(setProjectTemplatesPageSize(Number(event.target.value))),
      }} />
    <ConfirmationDialog open={Boolean(target)} title="Publicar template de projeto" ariaLabel="Confirmar publicação do template"
      confirmLabel="Publicar" loading={publishing} onClose={() => { setTarget(null); dispatch(clearProjectTemplatesMutation()); }} onConfirm={() => { void confirmPublication(); }}>
      Publicar “{target?.name}”, versão {target ? String(target.version) : ''}, torna esta versão ativa e impede alterações. O template ativo anterior será desativado e permanecerá disponível para consulta.
    </ConfirmationDialog>
    <Snackbar {...(saved ? savedSnackbar : errorSnackbar)} />
  </div>;
}
