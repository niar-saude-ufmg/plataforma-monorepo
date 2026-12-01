import { Input, PageIntro } from '@niar/ui';

export type ProjectStartProps = {
  title: string;
  onTitleChange: (title: string) => void;
  disabled?: boolean;
  titleError?: boolean;
};

export function ProjectStart({ title, onTitleChange, disabled = false, titleError = false }: ProjectStartProps) {
  return <>
    <PageIntro title="Início" aria-level={2} />
    <Input label="Título do projeto" fullWidth required disabled={disabled} value={title}
      error={titleError} helperText={titleError ? 'Informe o título do projeto.' : undefined}
      onChange={(event) => onTitleChange(event.target.value)} />
  </>;
}
