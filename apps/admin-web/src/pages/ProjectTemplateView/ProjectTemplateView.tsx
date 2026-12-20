import { useEffect, useState, type ChangeEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Button, Alert, EmptyState, Skeleton } from '@niar/ui';
import { useAppDispatch, useAppSelector } from "../../store/hooks";
import { fetchProjectTemplate } from "../../store/project-templates/project-templates.api";
import { selectProjectTemplatesDetail, selectProjectTemplatesSelected } from "../../store/project-templates/project-templates.selectors";
import { ProjectTemplatePreview } from "../../components/ProjectTemplatePreview";
import type { ProjectSectionTemplateResponse } from '@niar/contracts';
import type { ProjectTemplate } from '../../types/project-template.types';
import './ProjectTemplateView.scss';

function toPreviewTemplate(item: ProjectTemplate): Pick<
  ProjectSectionTemplateResponse,
  'name' | 'template_key' | 'version' | 'is_active' | 'published_at' | 'definition_json'
> {
  return {
    name: item.name,
    template_key: item.templateKey,
    version: item.version,
    is_active: item.isActive,
    published_at: item.publishedAt,
    definition_json: item.definitionJson,
  };
}

export function ProjectTemplateView() {
  const { id } = useParams<{ id: string }>();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const template = useAppSelector(selectProjectTemplatesSelected);
  const detail = useAppSelector(selectProjectTemplatesDetail);

  useEffect(() => {
    if (id) dispatch(fetchProjectTemplate(Number(id)));
  }, [dispatch, id]);

  if (detail.status === 'pending' || detail.status === 'idle') {
    return <Skeleton variant="rectangular" width="100%" lines={5} height={110} aria-label="Carregando o template" />;
  }

  if (detail.status === 'failed') {
    return (
      <EmptyState
        title="Erro ao carregar o template"
        description={detail.error?.message ?? 'Ocorreu um erro ao tentar carregar o template.'}
        action={<Button variant="outlined" onClick={() => { if (id) dispatch(fetchProjectTemplate(Number(id))); }}>Tentar novamente</Button>}
      />
    );
  }

  if (template) {
    return <ProjectTemplatePreview template={toPreviewTemplate(template)}>
      <div className="project-template-view__back-btn">
        <Button variant="outlined" size="large" color="secondary" onClick={() => navigate("..")}>
          Voltar
        </Button>
      </div>
    </ProjectTemplatePreview>;
  }
}
