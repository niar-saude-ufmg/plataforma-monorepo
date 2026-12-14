import { useRef, useState } from 'react';
import type { ProjectStartProps, ProjectStartSource } from '../../components/ProjectStart';
import type { ProjectContext, ProjectStageResult } from '../use-project/use-project.types';
import { projectStartSchema, projectTitleSchema } from './use-project-start.validators';

type StartField = 'title' | 'text' | 'file';
type FieldErrors = Partial<Record<StartField, string>>;

export function useProjectStart({ project, onImport }: {
  project: ProjectContext;
  onImport: (source: 'text' | 'docx', content: string | File) => Promise<void>;
}) {
  const [source, setSource] = useState<ProjectStartSource>('blank');
  const [text, setText] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const busy = useRef(false);
  const clearError = (field: StartField) => setErrors((current) => ({ ...current, [field]: undefined }));

  const onContinue = async () => {
    if (project.loading || project.saving || busy.current) return;
    const validation = projectStartSchema.safeParse({ title: project.title, source, text, file });
    if (!validation.success) {
      setErrors(Object.fromEntries(validation.error.issues.map((issue) => [issue.path[0], issue.message])) as FieldErrors);
      return;
    }
    setErrors({});
    busy.current = true;
    try {
      if (source !== 'blank') {
        setImporting(true);
        await onImport(source, source === 'text' ? text.trim() : file!);
        const next = project.steps[project.activeStep + 1];
        if (next) await project.goToStep(next.key);
        return;
      }
      const next = project.steps[project.activeStep + 1];
      if (next) await project.goToStep(next.key);
    } catch {
      // A API mantém o erro no estado da operação, exibido no Alert da página.
    } finally {
      busy.current = false;
      setImporting(false);
    }
  };

  const props = {
    title: project.title,
    onTitleChange: (value: string) => { clearError('title'); project.setTitle(value); },
    onTitleBlur: () => {
      const result = projectTitleSchema.safeParse(project.title);
      setErrors((current) => ({ ...current, title: result.success ? undefined : result.error.issues[0]?.message }));
    },
    source,
    onSourceChange: (next: ProjectStartSource) => { setErrors({}); setSource(next); },
    text,
    onTextChange: (next: string) => { clearError('text'); setText(next); },
    onTextBlur: () => {
      if (source === 'text') setErrors((current) => ({ ...current, text: text.trim() ? undefined : 'Informe o texto do projeto.' }));
    },
    file,
    onFileChange: (next: File | null) => {
      clearError('file');
      if (next && !next.name.toLowerCase().endsWith('.docx')) {
        setFile(null);
        setErrors((current) => ({ ...current, file: 'Selecione um arquivo no formato .docx.' }));
        return;
      }
      setFile(next);
    },
    importing,
    errors,
    disabled: project.loading || project.saving || importing,
  };
  const navigation = {
    onBack: project.onNavigateToProjects,
    onNext: onContinue,
  };
  return { props, navigation } satisfies ProjectStageResult<
    Omit<ProjectStartProps, 'texts' | 'onCancel' | 'onContinue'>,
    typeof navigation
  >;
}
