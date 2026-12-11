import type { CleaningVersion } from '../../types/assistant.types';
import type { ChatMessage } from '@niar/ui';
import type { ProjectDataEngineeringController } from '../../hooks/use-project-data-engineering/use-project-data-engineering';
import type { SubmissionStatus } from './ProjectSubmission.types';

export type CatalogState = 'ready' | 'loading' | 'empty' | 'error';
export type ScriptValidationResult = {
  syntax_ok: boolean; safety_ok: boolean; lint_ok: boolean; valid: boolean; issues: string[];
};
export type LocalVersion = Omit<CleaningVersion, 'validation_result'> & { validation_result: ScriptValidationResult | null };
export type EngineeringDataset = { id: string; name: string; description: string };
export type EngineeringTable = {
  name: string;
  description: string;
  columns: Array<{ name: string; type: string; key: string; description: string }>;
  samples: Array<Record<string, string | number>>;
};

export type DataEngineeringTexts = {
  navigationTitle: string;
  navigationAriaLabel: string;
  selection: {
    title: string;
    description: string;
    datasetLabel: string;
    catalogNotice: string;
    loading: string;
    empty: string;
    error: string;
    retry: string;
  };
  exploration: {
    title: string;
    description: string;
    catalogNotice: string;
    empty: string;
    structure: string;
    structureLabel: (name: string) => string;
    samplesLabel: (name: string) => string;
    preview: (count: number) => string;
    select: string;
    useTable: (name: string) => string;
    useColumn: (table: string, column: string) => string;
    columns: { name: string; type: string; key: string; description: string };
  };
  planning: {
    title: string;
    description: string;
    notice: string;
    topics: string;
    chatTitle: string;
    chatSubtitle: (datasetName: string) => string;
    emptyDataset: string;
    scriptHint: string;
  };
  script: {
    title: string;
    description: string;
    notice: string;
    status: {
      empty: string;
      changed: string;
      saved: (version: number) => string;
      restored: (version: number) => string;
      reference: (version: number, label: string, date: string) => string;
      changedDescription: string;
      restoredDescription: string;
      cleanDescription: string;
      emptyDescription: string;
      history: (count: number) => string;
      noChanges: string;
    };
    codeLabel: string;
    placeholder: string;
    editHint: string;
    actions: { generate: string; save: string; replan: string; restore: string };
  };
  validation: {
    title: string;
    description: string;
    stale: string;
    validating: string;
    valid: string;
    invalid: string;
    empty: string;
    validate: string;
    criteriaTitle: string;
    criteria: {
      syntax: { title: string; passed: string; failed: string };
      safety: { title: string; passed: string; failed: string };
      lint: { title: string; passed: string; failed: string };
    };
    noIssues: string;
    statusLabels: { passed: string; failed: string; warning: string };
    codeLabel: string;
  };
  submission: {
    title: string;
    sentTitle: string;
    description: string;
    sentDescription: string;
    untitled: string;
    documents: { project: string; questionnaire: string; engineering: string };
    versionDescription: string;
    projectDocument: string;
    questionnaireDocument: string;
    engineeringDocument: (validated: boolean) => string;
    futureVersion: string;
    validationRule: string;
    idleHint: string;
    sendingHint: string;
    errorHint: string;
    sentHint: string;
    sending: string;
    sendingDescription: (includeForm: boolean) => string;
    error: string;
    sent: string;
    idle: string;
    review: string;
    submit: string;
    exit: string;
    track: string;
  };
  dialogs: {
    generateTitle: string;
    replanTitle: string;
    restoreTitle: string;
    generateConfirm: string;
    replanConfirm: string;
    restoreConfirm: string;
    cancel: string;
    generateBody: string;
    generateHint: string;
    replanBody: string;
    replanHint: string;
    restoreBody: string;
    restoreLabel: string;
    versionLabel: (version: number) => string;
    savedAt: (date: string) => string;
  };
  navigation: {
    back: string;
    backToScript: string;
    continue: string;
    validate: string;
    goToSubmission: string;
    sending: string;
    retry: string;
    submit: string;
    saveAndExit: string;
  };
};

export type DatasetSelectionProps = {
  datasets: EngineeringDataset[];
  selected: string;
  onSelect: (id: string) => void;
  state: CatalogState;
  onRetry: () => void;
  texts: DataEngineeringTexts['selection'];
};

export type DatasetExplorationProps = {
  datasetName?: string;
  tables: EngineeringTable[];
  selected: string[];
  onChange: (selected: string[]) => void;
  texts: DataEngineeringTexts['exploration'];
};

export type DataPlanningProps = {
  datasetName?: string;
  messages: ChatMessage[];
  onMessagesChange: (messages: ChatMessage[]) => void;
  error: string;
  onError: (message: string) => void;
  onSend: () => Promise<ChatMessage>;
  texts: DataEngineeringTexts['planning'];
};

export type ScriptEditorProps = {
  formatVersionDate: (value: string) => string;
  script: string;
  onChange: (script: string) => void;
  status: 'draft' | 'saved' | 'restored';
  versions: LocalVersion[];
  reference: LocalVersion | undefined;
  changed: boolean;
  canRestore: boolean;
  onGenerate: () => void;
  onSave: () => void;
  onReplan: () => void;
  onRestore: () => void;
  texts: DataEngineeringTexts['script'];
};

export type ScriptValidationProps = {
  result: ScriptValidationResult | null;
  stale: boolean;
  busy: boolean;
  onValidate: () => void;
  texts: DataEngineeringTexts['validation'];
};

export type ProjectSubmissionProps = {
  includeForm: boolean;
  projectTitle: string;
  validated: boolean;
  status: SubmissionStatus;
  onReview: () => void;
  texts: DataEngineeringTexts['submission'];
};

export type DataEngineeringProps = {
  formatVersionDate: (value: string) => string;
  props: ProjectDataEngineeringController['props'];
  navigation: ProjectDataEngineeringController['navigation'];
  includeForm?: boolean;
  projectTitle?: string;
  onExit?: () => void;
  onTrack?: () => void;
  texts: DataEngineeringTexts;
  stepLabels: readonly string[];
  notice: string;
  actionLabels: { back: string; next: string };
};
