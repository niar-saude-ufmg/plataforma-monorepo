import { useEffect, useRef, useState } from 'react';
import type { ProjectStartProps, ProjectStartSource } from '../../components/ProjectStart';
import type { ProjectContext, ProjectStageResult } from '../use-project/use-project.types';

type ImportError = 'invalidFile' | null;

export function useProjectStart({ project }: { project: ProjectContext }) {
  const [source, setSource] = useState<ProjectStartSource>('blank');
  const [text, setText] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<ImportError>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const busy = useRef(false);

  const resetImport = () => {
    clearTimeout(timer.current);
    busy.current = false;
    setImporting(false);
    setError(null);
  };
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (project.currentStep.key !== 'start') resetImport();
  }, [project.currentStep.key]);

  const onContinue = () => {
    if (project.loading || project.saving || busy.current) return;
    const next = project.steps[project.activeStep + 1];
    if (!next) return;
    const hasImport = source === 'text' ? Boolean(text.trim()) : source === 'docx' && file !== null;
    setError(null);
    if (!hasImport) {
      void project.goToStep(next.key);
      return;
    }
    busy.current = true;
    setImporting(true);
    // Simula somente o feedback; importação e persistência virão na integração.
    timer.current = setTimeout(() => {
      busy.current = false;
      setImporting(false);
      void project.goToStep(next.key);
    }, 600);
  };

  const props = {
    title: project.title,
    onTitleChange: project.setTitle,
    source,
    onSourceChange: (next: ProjectStartSource) => { resetImport(); setSource(next); },
    text,
    onTextChange: (next: string) => { resetImport(); setText(next); },
    file,
    onFileChange: (next: File | null) => {
      resetImport();
      if (next && !next.name.toLowerCase().endsWith('.docx')) {
        setFile(null);
        setError('invalidFile');
        return;
      }
      setFile(next);
    },
    importing,
    disabled: project.loading || project.saving,
  };
  const navigation = { onBack: project.onNavigateToProjects, onNext: onContinue };
  return { props, navigation, error } satisfies ProjectStageResult<
    Omit<ProjectStartProps, 'texts' | 'onCancel' | 'onContinue' | 'errorMessage'>,
    typeof navigation
  > & { error: ImportError };
}
