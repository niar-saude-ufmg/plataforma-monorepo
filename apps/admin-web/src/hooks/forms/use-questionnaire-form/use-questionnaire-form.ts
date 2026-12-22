import { useCallback, useMemo, useState } from 'react';
import type {
  CreateQuestionnaireInput,
  QuestionnaireItem,
  QuestionnaireSection,
} from '@niar/contracts';
import type { Questionnaire } from '../../../types/questionnaire.types';
import {
  firstQuestionnaireError,
  normalizeQuestionnaire,
  validateQuestionnaire,
  validateQuestionnaireSection,
  validateQuestionnaireSectionBasics,
  validateQuestionnaireSectionItems,
  type QuestionnaireValidationIssue,
} from './use-questionnaire-form.validators';

export type QuestionnaireFormMode = 'create' | 'edit' | 'copy';
export type QuestionnaireSectionStep = 0 | 1 | 2 | 3;
export type QuestionnaireSectionEditorState = {
  originalIndex: number | null;
  value: QuestionnaireSection;
  step: QuestionnaireSectionStep;
};

const EMPTY_VALUE: CreateQuestionnaireInput = { key: '', title: '', use_in_project: false, sections: [] };

const clone = <T,>(value: T): T => structuredClone(value);

export const emptyQuestionnaireSection = (): QuestionnaireSection => ({ id: '', title: '', questions: [] });

export function emptyQuestionnaireItem(kind: 'simple' | 'group' | 'table'): QuestionnaireItem {
  if (kind === 'group') return {
    id: '', type: 'group', fields: [{ id: '', type: 'text', label: '', required: false }],
  };
  if (kind === 'table') return {
    id: '', type: 'table', label: '', required: false,
    columns: [{ id: '', label: '', type: 'text' }],
  };
  return { id: '', type: 'text', label: '', required: false };
}

export function questionnaireToFormValue(questionnaire: Questionnaire): CreateQuestionnaireInput {
  const { version: _version, ...definition } = clone(questionnaire.definitionJson);
  return {
    ...definition,
    key: questionnaire.key,
    title: questionnaire.title,
    use_in_project: questionnaire.useInProject,
  };
}

type UseQuestionnaireFormOptions = {
  mode: QuestionnaireFormMode;
  initialQuestionnaire?: Questionnaire;
};

export function useQuestionnaireForm({ mode, initialQuestionnaire }: UseQuestionnaireFormOptions) {
  const initialValue = useMemo(() => initialQuestionnaire
    ? questionnaireToFormValue(initialQuestionnaire)
    : clone(EMPTY_VALUE), [initialQuestionnaire]);
  const [value, setValue] = useState<CreateQuestionnaireInput>(initialValue);
  const [editor, setEditor] = useState<QuestionnaireSectionEditorState | null>(null);
  const [issues, setIssues] = useState<QuestionnaireValidationIssue[]>([]);
  const [initializedFrom, setInitializedFrom] = useState<number | 'new' | null>(initialQuestionnaire?.id ?? (mode === 'create' ? 'new' : null));

  const initialize = useCallback((questionnaire?: Questionnaire) => {
    setValue(questionnaire ? questionnaireToFormValue(questionnaire) : clone(EMPTY_VALUE));
    setEditor(null);
    setIssues([]);
    setInitializedFrom(questionnaire?.id ?? 'new');
  }, []);

  const updateDetails = useCallback((details: Pick<CreateQuestionnaireInput, 'key' | 'title' | 'use_in_project' | 'information'>) => {
    setValue((current) => {
      const { information: _information, ...currentWithoutInformation } = current;
      return { ...currentWithoutInformation, ...details };
    });
    setIssues((current) => current.filter(({ path }) => !['key', 'title', 'information'].some((prefix) => path === prefix || path.startsWith(`${prefix}.`))));
  }, []);

  const referenceOptions = useMemo(() => {
    const limit = editor?.originalIndex ?? value.sections.length;
    return value.sections.slice(0, limit).flatMap((section) => {
      if (section.reference) return [];
      return section.questions.flatMap((item) => item.type === 'table' && item.reference
        ? [{ value: item.id, label: `${section.title} — ${item.title || item.label || item.id}` }]
        : []);
    });
  }, [editor?.originalIndex, value.sections]);

  const startSection = useCallback(() => {
    setEditor({ originalIndex: null, value: emptyQuestionnaireSection(), step: 0 });
    setIssues([]);
  }, []);

  const editSection = useCallback((sectionId: string) => {
    const index = value.sections.findIndex((section) => section.id === sectionId);
    if (index < 0) return;
    setEditor({ originalIndex: index, value: clone(value.sections[index]), step: 0 });
    setIssues([]);
  }, [value.sections]);

  const updateSection = useCallback((next: QuestionnaireSection | ((current: QuestionnaireSection) => QuestionnaireSection)) => {
    setEditor((current) => current ? {
      ...current,
      value: typeof next === 'function' ? next(current.value) : next,
    } : null);
    setIssues([]);
  }, []);

  const cancelSection = useCallback(() => {
    setEditor(null);
    setIssues([]);
  }, []);

  const previousStep = useCallback(() => {
    setEditor((current) => current && current.step > 0
      ? { ...current, step: (current.step - 1) as QuestionnaireSectionStep }
      : current);
    setIssues([]);
  }, []);

  const nextStep = useCallback(() => {
    if (!editor || editor.step >= 3) return false;
    const nextIssues = editor.step === 0
      ? validateQuestionnaireSectionBasics(editor.value, referenceOptions)
      : editor.step === 1
        ? validateQuestionnaireSectionItems(editor.value).filter(({ path }) => !path.includes('.options') && !path.includes('.columns') && !path.includes('.reference'))
        : validateQuestionnaireSection(editor.value, referenceOptions);
    if (nextIssues.length) {
      setIssues(nextIssues);
      return false;
    }
    setIssues([]);
    setEditor({ ...editor, step: (editor.step + 1) as QuestionnaireSectionStep });
    return true;
  }, [editor, referenceOptions]);

  const confirmSection = useCallback(() => {
    if (!editor) return false;
    const sectionIssues = validateQuestionnaireSection(editor.value, referenceOptions);
    const duplicateIndex = value.sections.findIndex((section, index) =>
      index !== editor.originalIndex && section.id.trim() === editor.value.id.trim());
    if (duplicateIndex >= 0) sectionIssues.push({ path: 'section.id', message: 'Os IDs das seções devem ser únicos.' });
    if (sectionIssues.length) {
      setIssues(sectionIssues);
      return false;
    }
    const nextSections = [...value.sections];
    if (editor.originalIndex === null) nextSections.push(clone(editor.value));
    else nextSections[editor.originalIndex] = clone(editor.value);
    const allIssues = validateQuestionnaire({ ...value, sections: nextSections })
      .filter(({ path }) => path.startsWith('sections.') && path.includes('.reference'));
    if (allIssues.length) {
      setIssues(allIssues.map((entry) => ({ ...entry, path: 'section.reference' })));
      return false;
    }
    setValue((current) => ({ ...current, sections: nextSections }));
    setEditor(null);
    setIssues([]);
    return true;
  }, [editor, referenceOptions, value]);

  const removeSection = useCallback((sectionId: string) => {
    const nextSections = value.sections.filter((section) => section.id !== sectionId);
    const referenceIssues = validateQuestionnaire({ ...value, sections: nextSections })
      .filter(({ path }) => path.includes('.reference'));
    if (referenceIssues.length) {
      setIssues([{ path: 'sections', message: 'Esta seção fornece uma tabela usada por outra seção. Remova ou altere a referência antes de excluir.' }]);
      return false;
    }
    setValue((current) => ({ ...current, sections: nextSections }));
    setIssues([]);
    return true;
  }, [value]);

  const prepareSubmit = useCallback(() => {
    if (editor) {
      setIssues([{ path: 'sections', message: 'Conclua ou cancele a edição da seção antes de salvar o artefato.' }]);
      return null;
    }
    const normalized = normalizeQuestionnaire(value);
    const nextIssues = validateQuestionnaire(normalized);
    if (nextIssues.length) {
      setIssues(nextIssues);
      return null;
    }
    setIssues([]);
    return normalized;
  }, [editor, value]);

  return {
    mode,
    value,
    editor,
    issues,
    initializedFrom,
    referenceOptions,
    initialize,
    updateDetails,
    setValue,
    startSection,
    editSection,
    updateSection,
    cancelSection,
    previousStep,
    nextStep,
    confirmSection,
    removeSection,
    prepareSubmit,
    error: (path: string) => firstQuestionnaireError(issues, path),
  };
}

export type UseQuestionnaireForm = ReturnType<typeof useQuestionnaireForm>;
