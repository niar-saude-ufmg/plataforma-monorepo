import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Alert, Button, EmptyState, Skeleton, Snackbar } from '@niar/ui';
import {
  ProjectSectionActions,
  ProjectSectionGuidance,
  ProjectSectionItem,
  ProjectTemplateActions,
  ProjectTemplateDetails,
  ProjectTemplateForm,
} from '../../components/ProjectTemplateForm';
import { useApiError } from '../../hooks/use-api-error/use-api-error';
import { useProjectTemplateForm } from '../../hooks/forms/use-project-template-form/use-project-template-form';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import {
  createProjectTemplate,
  fetchProjectTemplate,
  updateProjectTemplate,
} from '../../store/project-templates/project-templates.api';
import {
  selectProjectTemplatesDetail,
  selectProjectTemplatesMutation,
  selectProjectTemplatesSelected,
} from '../../store/project-templates/project-templates.selectors';
import { clearProjectTemplatesMutation } from '../../store/project-templates/project-templates.slice';
import { canEditProjectTemplate } from '../ProjectTemplates/ProjectTemplates.presentation';
import './ProjectSectionTemplate.scss';

type Mode = 'create' | 'edit' | 'copy';

const HEADERS: Record<Mode, { title: string; description: string; save: string }> = {
  create: { title: 'Novo template', description: 'Defina as seções do projeto e as orientações para preenchê-las.', save: 'Salvar' },
  edit: { title: 'Editar template', description: 'Edite as seções da versão salva. Nome, chave e versão são somente leitura.', save: 'Salvar alterações' },
  copy: { title: 'Nova versão', description: 'As seções foram copiadas. Edite os campos antes de salvar a nova versão.', save: 'Salvar' },
};

export function ProjectSectionTemplate() {
  const { pathname } = useLocation();
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const originId = searchParams.get('origem');
  const mode: Mode = pathname.includes('/editar/') ? 'edit' : originId ? 'copy' : 'create';
  const sourceId = mode === 'edit' ? Number(id) : mode === 'copy' ? Number(originId) : null;
  // Cada modo/origem monta um formulário novo, sem reaproveitar o estado anterior
  return <ProjectSectionTemplateEditor key={`${mode}:${sourceId ?? 'novo'}`} mode={mode} sourceId={sourceId} />;
}

function ProjectSectionTemplateEditor({ mode, sourceId }: { mode: Mode; sourceId: number | null }) {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const selected = useAppSelector(selectProjectTemplatesSelected);
  const detail = useAppSelector(selectProjectTemplatesDetail);
  const mutation = useAppSelector(selectProjectTemplatesMutation);
  const form = useProjectTemplateForm();
  const { draft, errors, reset } = form;
  const initialized = useRef(sourceId === null);
  const submitting = useRef(false);
  const source = sourceId !== null && selected?.id === sourceId ? selected : null;
  const busy = mutation.status === 'pending';
  const validSource = sourceId !== null && Number.isInteger(sourceId) && sourceId > 0;

  const active = useRef(true);
  const [loadFailed, setLoadFailed] = useState(false);

  // Busca sempre o detalhe pelo ID e preenche o formulário com a resposta dessa busca
  const load = useCallback(async (id: number) => {
    setLoadFailed(false);
    const result = await dispatch(fetchProjectTemplate(id));
    if (!active.current) return;
    if (fetchProjectTemplate.fulfilled.match(result)) {
      reset(result.payload);
      initialized.current = true;
    } else setLoadFailed(true);
  }, [dispatch, reset]);

  useEffect(() => {
    active.current = true;
    dispatch(clearProjectTemplatesMutation());
    if (validSource) void load(sourceId);
    return () => { active.current = false; };
  }, [dispatch, load, sourceId, validSource]);

  const backToList = () => {
    if (busy) return;
    dispatch(clearProjectTemplatesMutation());
    navigate('..');
  };

  const save = async () => {
    if (busy || submitting.current) return;
    const input = form.validate();
    if (!input) return;
    submitting.current = true;
    const result = mode === 'edit' && source
      ? await dispatch(updateProjectTemplate({ id: source.id, input: { name: input.name, definition_json: input.definition_json } }))
      : await dispatch(createProjectTemplate(input));
    submitting.current = false;
    if (createProjectTemplate.fulfilled.match(result) || updateProjectTemplate.fulfilled.match(result)) navigate('..');
  };

  const errorSnackbar = useApiError(mutation.error, () => dispatch(clearProjectTemplatesMutation()),
    'Não foi possível salvar o template. Tente novamente.');

  const back = <Button variant="outlined" color="secondary" onClick={backToList}>Voltar para a lista</Button>;

  if (sourceId !== null && !validSource) {
    return <EmptyState title="Template não encontrado" description="Confira o endereço e tente novamente." action={back} />;
  }

  if (sourceId !== null && loadFailed) {
    return <EmptyState title="Não foi possível carregar o template"
      description={detail.error?.message ?? 'Tente novamente para carregar os dados.'}
      action={<div className="project-section-template__state-actions">
        {back}
        <Button variant="outlined" onClick={() => { void load(sourceId); }}>Tentar novamente</Button>
      </div>} />;
  }

  if (sourceId !== null && (!source || !initialized.current)) {
    return <Skeleton variant="rectangular" width="100%" lines={4} height={110} aria-label="Carregando o template" />;
  }

  if (mode === 'edit' && source && !canEditProjectTemplate(source)) {
    return <EmptyState title="Esta versão já foi publicada"
      description="Versões publicadas não podem ser alteradas. Crie uma nova versão a partir dela."
      action={<div className="project-section-template__state-actions">
        {back}
        <Button variant="contained" onClick={() => navigate(`../novo?origem=${source.id}`)}>Nova versão</Button>
      </div>} />;
  }

  const count = draft.sections.length;

  return <div className="project-section-template">
    <ProjectTemplateForm title={HEADERS[mode].title} description={HEADERS[mode].description}>
      <ProjectTemplateDetails
        value={{ template_key: draft.templateKey, name: draft.name }}
        onChange={form.setDetails}
        version={mode === 'edit' ? source?.version : undefined}
        keyDisabled={mode !== 'create'}
        disabled={busy || mode === 'edit'}
        errors={errors.details} />
      {errors.form && <Alert severity="error">{errors.form}</Alert>}
      {draft.sections.map((section, position) => <ProjectSectionItem
        key={section.editorId}
        sectionNumber={position + 1}
        value={{ key: section.key, label: section.label, required: section.required, prompt: section.prompt,
          guidance: section.guidance.map(({ value }) => value) }}
        onChange={(value) => form.updateSection(section.editorId, value)}
        disabled={busy}
        errors={errors.sections[section.editorId]}>
        <ProjectSectionGuidance
          rows={section.guidance}
          disabled={busy}
          onChange={(guidanceId, value) => form.updateGuidance(section.editorId, guidanceId, value)}
          onAdd={(afterId) => form.addGuidance(section.editorId, afterId)}
          onRemove={(guidanceId) => form.removeGuidance(section.editorId, guidanceId)} />
        <ProjectSectionActions
          position={position}
          count={count}
          disabled={busy}
          onAdd={() => form.addSection(section.editorId)}
          onRemove={() => form.removeSection(section.editorId)}
          onMoveUp={() => form.moveSection(section.editorId, -1)}
          onMoveDown={() => form.moveSection(section.editorId, 1)} />
      </ProjectSectionItem>)}
      <ProjectTemplateActions>
        <Button variant="outlined" color="secondary" size="large" disabled={busy} onClick={backToList}>Cancelar</Button>
        <Button variant="contained" size="large" disabled={busy} onClick={() => { void save(); }}>
          {busy ? 'Salvando…' : HEADERS[mode].save}
        </Button>
      </ProjectTemplateActions>
    </ProjectTemplateForm>
    <Snackbar {...errorSnackbar} />
  </div>;
}
