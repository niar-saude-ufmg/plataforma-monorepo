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
  texts: {
    title: string;
    titleLabel: string;
    tabsLabel: string;
    options: readonly { value: ProjectStartSource; label: string }[];
    panelTitles: Record<ProjectStartSource, string>;
    blankDescription: string;
    nextHint: string;
    textDescription: string;
    textLabel: string;
    importHint: string;
    docxDescription: string;
    selectedFile: string;
    removeFile: string;
    selectFile: string;
    uploadDescription: string;
    importing: string;
    cancel: string;
    next: string;
  };
  importing: boolean;
  errorMessage?: string;
  disabled?: boolean;
};

export function ProjectStart({
  title, onTitleChange, source, onSourceChange, text, onTextChange,
  file, onFileChange, onCancel, onContinue, texts, importing,
  disabled = false, errorMessage,
}: ProjectStartProps) {
  return <div className="project-start">
    <PageIntro title={texts.title} aria-level={2} />
    <Input label={texts.titleLabel} fullWidth required disabled={disabled} value={title}
      onChange={(event) => onTitleChange(event.target.value)} />

    <div className="project-start__source">
      <Tabs aria-label={texts.tabsLabel} options={[...texts.options]} value={source}
        onChange={(_event, value) => onSourceChange(value as ProjectStartSource)} />

      <div className="project-start__panel" role="tabpanel" aria-label={texts.panelTitles[source]}>
        <h3 className="project-start__title">{texts.panelTitles[source]}</h3>

        {source === 'blank' && <>
          <p className="project-start__text">
            {texts.blankDescription}
          </p>
          <p className="project-start__text">{texts.nextHint}</p>
        </>}

        {source === 'text' && <>
          <p className="project-start__text">
            {texts.textDescription}
          </p>
          <Textarea label={texts.textLabel} fullWidth minRows={8} disabled={disabled || importing}
            value={text} onChange={(event) => onTextChange(event.target.value)} />
          <p className="project-start__text">{texts.importHint}</p>
        </>}

        {source === 'docx' && <>
          <p className="project-start__text">
            {texts.docxDescription}
          </p>
          {file
            ? <div className="project-start__file">
                <div>
                  <p className="project-start__file-name">{file.name}</p>
                  <p className="project-start__hint">{Math.ceil(file.size / 1024)} KB · {texts.selectedFile}</p>
                </div>
                <Button variant="outlined" disabled={disabled || importing}
                  onClick={() => onFileChange(null)}>{texts.removeFile}</Button>
              </div>
            : <FileUpload accept=".docx" label={texts.selectFile} disabled={disabled || importing}
                description={texts.uploadDescription}
                onChange={(files) => onFileChange(files.at(-1) ?? null)} />}
          <p className="project-start__text">{texts.importHint}</p>
        </>}

        {importing && <Alert severity="info" role="status">{texts.importing}</Alert>}
        {errorMessage && <Alert severity="error">{errorMessage}</Alert>}
      </div>
    </div>

    <StepNavigation disabled={disabled} nextDisabled={importing}
      backLabel={texts.cancel} nextLabel={texts.next}
      onBack={onCancel} onNext={onContinue} />
  </div>;
}
