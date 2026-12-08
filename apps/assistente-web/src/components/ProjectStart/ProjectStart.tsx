import { useEffect, useRef, useState } from 'react';
import { Alert, FileUpload, Input, Button, PageIntro, Tabs, Textarea } from '@niar/ui';
import { StepNavigation } from '../StepNavigation';
import './ProjectStart.scss';

/** Origem do conteúdo inicial do projeto. */
export type ProjectStartSource = 'blank' | 'text' | 'docx';

export type ProjectStartProps = {
  title: string;
  onTitleChange: (title: string) => void;
  source: ProjectStartSource;
  onSourceChange: (source: ProjectStartSource) => void;
  text: string;
  onTextChange: (text: string) => void;
  file: File | null;
  onFileChange: (file: File | null) => void;
  onCancel: () => void;
  onContinue: () => void;
  /** Define se a próxima etapa é o formulário FIAR. */
  includeForm?: boolean;
  disabled?: boolean;
  titleError?: boolean;
};

const SOURCE_OPTIONS = [
  { value: 'blank', label: 'Começar do zero' },
  { value: 'text', label: 'Importar texto' },
  { value: 'docx', label: 'Importar DOCX' },
] as const;

const PANEL_TITLES: Record<ProjectStartSource, string> = {
  blank: 'Projeto em branco',
  text: 'Importar texto',
  docx: 'Importar documento',
};

const IMPORT_HINT = 'Na etapa Projeto de pesquisa, você poderá revisar e editar o conteúdo de cada seção.';

/** Tempo da importação simulada enquanto a integração não existe. */
const PREVIEW_IMPORT_DELAY = 600;

const isDocx = (file: File) => file.name.toLowerCase().endsWith('.docx');

export function ProjectStart({
  title, onTitleChange, source, onSourceChange, text, onTextChange,
  file, onFileChange, onCancel, onContinue, includeForm = false,
  disabled = false, titleError = false,
}: ProjectStartProps) {
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const reset = () => {
    if (timer.current) clearTimeout(timer.current);
    setImporting(false);
    setError('');
  };

  const handleSourceChange = (next: ProjectStartSource) => {
    reset();
    onSourceChange(next);
  };

  const handleFileSelect = (files: File[]) => {
    const selected = files.length > 0 ? files[files.length - 1] : null;
    reset();
    if (selected && !isDocx(selected)) {
      onFileChange(null);
      setError('Selecione um arquivo no formato .docx.');
      return;
    }
    onFileChange(selected);
  };

  // A importação real acontecerá depois; aqui só representamos o estado.
  const simulateImport = () => {
    setError('');
    setImporting(true);
    timer.current = setTimeout(() => { setImporting(false); onContinue(); }, PREVIEW_IMPORT_DELAY);
  };

  const handleContinue = () => {
    if (source === 'blank') { onContinue(); return; }
    if (source === 'text' && !text.trim()) {
      setError('Cole o texto do projeto antes de importar.');
      return;
    }
    if (source === 'docx' && !file) {
      setError('Selecione um arquivo .docx antes de importar.');
      return;
    }
    simulateImport();
  };

  const nextStepHint = includeForm
    ? 'Na próxima etapa, você preencherá o formulário FIAR antes de avançar para a escrita do projeto.'
    : 'Na próxima etapa, você avançará para a escrita do projeto.';

  // Sem formulário ativo a importação não passa pelo FIAR.
  const importHint = includeForm
    ? `Depois da importação, você preencherá o formulário FIAR. ${IMPORT_HINT}`
    : IMPORT_HINT;

  return <>
    <PageIntro title="Início" aria-level={2} />
    <Input label="Título do projeto" fullWidth required disabled={disabled} value={title}
      error={titleError} helperText={titleError ? 'Informe o título do projeto.' : undefined}
      onChange={(event) => onTitleChange(event.target.value)} />

    <div className="project-start__source">
      <Tabs aria-label="Como começar o projeto" options={SOURCE_OPTIONS} value={source}
        onChange={(_event, value) => handleSourceChange(value as ProjectStartSource)} />

      <div className="project-start__panel" role="tabpanel" aria-label={PANEL_TITLES[source]}>
        <h3 className="project-start__title">{PANEL_TITLES[source]}</h3>

        {source === 'blank' && <>
          <p className="project-start__text">
            Crie um documento vazio e preencha as seções manualmente ou com o apoio do chat de cada seção, na etapa Projeto de pesquisa.
          </p>
          <p className="project-start__text">{nextStepHint}</p>
        </>}

        {source === 'text' && <>
          <p className="project-start__text">
            Cole o texto completo do seu projeto. Ao continuar, o assistente organizará o conteúdo nas seções do documento.
          </p>
          <Textarea label="Texto completo do projeto" fullWidth minRows={8} disabled={disabled || importing}
            value={text} onChange={(event) => { reset(); onTextChange(event.target.value); }} />
          <p className="project-start__text">{importHint}</p>
        </>}

        {source === 'docx' && <>
          <p className="project-start__text">
            Selecione um arquivo Word (.docx). Ao continuar, o assistente extrairá o texto e organizará o conteúdo nas seções do documento.
          </p>
          {file
            ? <div className="project-start__file">
                <div>
                  <p className="project-start__file-name">{file.name}</p>
                  <p className="project-start__hint">{Math.ceil(file.size / 1024)} KB · arquivo selecionado, ainda não enviado</p>
                </div>
                <Button variant="outlined" disabled={disabled || importing}
                  onClick={() => { reset(); onFileChange(null); }}>Remover arquivo</Button>
              </div>
            : <FileUpload accept=".docx" label="Selecionar arquivo" disabled={disabled || importing}
                description="Arraste seu documento Word (.docx) ou selecione no dispositivo."
                onChange={handleFileSelect} />}
          <p className="project-start__text">{importHint}</p>
        </>}

        {importing && <Alert severity="info" role="status">Importando conteúdo...</Alert>}
        {error && <Alert severity="error">{error}</Alert>}
      </div>
    </div>

    <StepNavigation disabled={disabled} nextDisabled={importing}
      backLabel="Cancelar" nextLabel={source === 'blank' ? 'Continuar' : 'Importar e continuar'}
      onBack={onCancel} onNext={handleContinue} />
  </>;
}
