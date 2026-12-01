import './Projects.scss';
import { useEffect } from 'react';
import { Alert, Button, Listing, StatusChip, type TableColumn } from '@niar/ui';
import { useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { getProjects } from '../../store/projects/projects.api';
import { selectProjects, selectProjectsError, selectProjectsLoading } from '../../store/projects/projects.selectors';
import { assistantRoute } from '../../routes';
import { newAssistantRoute, researcherPlatformRoute } from '../../routes/assistant-routes';
import { projectPresentation, projectUpdatedAt } from './Projects.presentation';

export function Projects() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const projects = useAppSelector(selectProjects);
  const loading = useAppSelector(selectProjectsLoading);
  const error = useAppSelector(selectProjectsError);
  useEffect(() => { void dispatch(getProjects()); }, [dispatch]);
  const rows = projects.map((project) => ({ ...project, presentation: projectPresentation(project) }));
  type Row = (typeof rows)[number];
  const columns: TableColumn<Row>[] = [
    { key: 'title', label: 'Projeto', render: (_, row) => row.title || 'Projeto sem título' },
    { key: 'presentation', label: 'Status', render: (_, row) => <StatusChip label={row.presentation.label} status={row.presentation.color} /> },
    { key: 'submission', label: 'Versão', render: (_, row) => row.presentation.version },
    { key: 'updated_at', label: 'Atualizado', render: (_, row) => <span className="assistant-next-date">{projectUpdatedAt(row.updated_at)}</span> },
    { variant: 'actions', label: 'Ações', render: (_, row) => row.presentation.editable
      ? <Button size="small" variant="outlined" onClick={() => navigate(typeof row.section_data._assistant_step === 'string' ? newAssistantRoute(`/projetos/${row.id}`) : assistantRoute(`/projects/${row.id}`))}>{row.presentation.action}</Button>
      : <Button size="small" variant="outlined" href={researcherPlatformRoute('projetos')}>Acompanhar</Button> },
  ];
  const newProjectButton = <Button variant="contained" onClick={() => navigate(newAssistantRoute('/projetos/novo'))}>Novo projeto</Button>;
  return <div className="assistant-next-page">
    {error && <Alert severity="error" action={<Button size="small" onClick={() => { void dispatch(getProjects()); }}>Tentar novamente</Button>}>{error.message}</Alert>}
    <Listing title="Projetos"
      description="Continue seus rascunhos, edite os projetos com alterações solicitadas ou acompanhe os enviados na Plataforma."
      action={newProjectButton} columns={columns} rows={error ? [] : rows} loading={loading}
      aria-label="Projetos do assistente"
      emptyState={{ title: error ? 'Não foi possível carregar os projetos' : 'Nenhum projeto por enquanto',
        description: error ? 'Tente novamente para consultar seus projetos.' : 'Inicie um projeto para começar a documentar sua pesquisa.',
        action: error ? undefined : newProjectButton }} />
  </div>;
}
