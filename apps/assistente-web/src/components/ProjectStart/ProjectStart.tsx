import { Alert, FileUpload, Input, Button, PageIntro, Tabs, Textarea } from '@niar/ui';
import { StepNavigation } from '../StepNavigation';
import type { ProjectStartProps, ProjectStartSource } from './ProjectStart.types';
import './ProjectStart.scss';
export type { ProjectStartProps, ProjectStartSource } from './ProjectStart.types';

export function ProjectStart({
  title, onTitleChange, onTitleBlur, source, onSourceChange, text, onTextChange, onTextBlur,
  file, onFileChange, onCancel, onContinue, texts, importing,
  disabled = false, errors,
}: ProjectStartProps) {
  return <div className="project-start">
    <PageIntro title={texts.title} aria-level={2} />
    <Input label={texts.titleLabel} fullWidth required disabled={disabled} value={title}
      error={Boolean(errors.title)} helperText={errors.title} onBlur={onTitleBlur}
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
            error={Boolean(errors.text)} helperText={errors.text} onBlur={onTextBlur}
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
                error={Boolean(errors.file)} helperText={errors.file}
                description={texts.uploadDescription}
                onChange={(files) => onFileChange(files.at(-1) ?? null)} />}
          <p className="project-start__text">{texts.importHint}</p>
        </>}

        {importing && <Alert severity="info" role="status">{texts.importing}</Alert>}
      </div>
    </div>

    <StepNavigation disabled={disabled} nextDisabled={importing}
      backLabel={texts.cancel} nextLabel={importing ? texts.importingButton : texts.next}
      onBack={onCancel} onNext={onContinue} />
  </div>;
}
