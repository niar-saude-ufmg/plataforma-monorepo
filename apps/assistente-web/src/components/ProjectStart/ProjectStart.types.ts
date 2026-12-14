export type ProjectStartSource = 'blank' | 'text' | 'docx';

export type ProjectStartTexts = {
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
  importingButton: string;
  cancel: string;
  next: string;
};

export type ProjectStartProps = {
  title: string;
  onTitleChange: (title: string) => void;
  onTitleBlur: () => void;
  source: ProjectStartSource;
  onSourceChange: (source: ProjectStartSource) => void;
  text: string;
  onTextChange: (text: string) => void;
  onTextBlur: () => void;
  file: File | null;
  onFileChange: (file: File | null) => void;
  onCancel: () => void;
  onContinue: () => void;
  texts: ProjectStartTexts;
  importing: boolean;
  errors: Partial<Record<'title' | 'text' | 'file', string>>;
  disabled?: boolean;
};
