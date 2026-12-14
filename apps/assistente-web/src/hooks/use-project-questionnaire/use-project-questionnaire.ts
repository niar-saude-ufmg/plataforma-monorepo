import { reconcileQuestionnaireAnswers } from '@niar/shared';
import type {
  ProjectQuestionnaireResponse,
  QuestionnaireDraftAnswersInput,
  QuestionnaireGroupAnswers,
  QuestionnaireItemAnswers,
} from '@niar/contracts';
import { useEffect, useState } from 'react';
import type { ProjectContext, ProjectStageResult } from '../use-project/use-project.types';
import type { ProjectQuestionnaireProps } from '../../components/ProjectQuestionnaire/ProjectQuestionnaire';
import {
  getQuestionnaireNavigationIndex,
  getQuestionnaireNavigationItems,
  getQuestionnaireNavigationView,
} from './use-project-questionnaire.steps';

const AUTO_FILLED_QUESTIONNAIRE_FIELDS = {
  projectName: ['controle_nome', 'a1_nome_projeto'],
  openedAt: ['controle_abertura'],
  updatedAt: ['controle_atualizacao'],
  updatedBy: ['controle_autor'],
  institutionAndTeam: ['a1_instituicao_equipe'],
} as const;

const formatDocumentDate = (value: string | undefined) => {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC' }).format(date);
};
const hasOwn = (value: object, key: string) => Object.prototype.hasOwnProperty.call(value, key);

function addGeneratedQuestionnaireAnswers(
  questionnaire: ProjectQuestionnaireResponse,
  savedAnswers: QuestionnaireDraftAnswersInput | undefined,
  values: Record<keyof typeof AUTO_FILLED_QUESTIONNAIRE_FIELDS, string>,
): QuestionnaireDraftAnswersInput {
  const previousAnswers = savedAnswers?.questionnaire_id === questionnaire.id ? savedAnswers : undefined;
  const generatedValues = Object.fromEntries(
    (Object.entries(AUTO_FILLED_QUESTIONNAIRE_FIELDS) as [keyof typeof AUTO_FILLED_QUESTIONNAIRE_FIELDS, readonly string[]][])
      .flatMap(([key, fieldIds]) => fieldIds.map((fieldId) => [fieldId, values[key]]))
      .filter(([, value]) => typeof value === 'string' && value.trim().length > 0),
  );
  const availableFieldIds = new Set(questionnaire.definition_json.sections.flatMap((section) => section.questions.flatMap((question) => [
    question.id,
    ...(question.type === 'group' ? question.fields.map((field) => field.id) : []),
  ])));
  if (!Object.keys(generatedValues).some((fieldId) => availableFieldIds.has(fieldId))) {
    return previousAnswers ?? { questionnaire_id: questionnaire.id, sections: {} };
  }

  const sections = { ...previousAnswers?.sections };
  questionnaire.definition_json.sections.forEach((section) => {
    const existing = sections[section.id];
    const sectionAnswers: QuestionnaireItemAnswers = existing && !Array.isArray(existing) ? existing : {};
    const nextSectionAnswers: QuestionnaireItemAnswers = { ...sectionAnswers };
    let changed = false;

    section.questions.forEach((question) => {
      if (question.type === 'group') {
        const compatibleFields = question.fields.filter((field) => hasOwn(generatedValues, field.id));
        if (compatibleFields.length === 0) return;
        const existingGroup = nextSectionAnswers[question.id];
        const groupAnswers: QuestionnaireGroupAnswers = existingGroup && typeof existingGroup === 'object' && !Array.isArray(existingGroup) ? existingGroup : {};
        const nextGroupAnswers = { ...groupAnswers };
        let groupChanged = false;
        compatibleFields.forEach(({ id: fieldId }) => {
          if (!hasOwn(nextGroupAnswers, fieldId)) {
            nextGroupAnswers[fieldId] = generatedValues[fieldId as keyof typeof generatedValues];
            changed = true;
            groupChanged = true;
          }
        });
        if (groupChanged) nextSectionAnswers[question.id] = nextGroupAnswers;
      } else if (hasOwn(generatedValues, question.id) && !hasOwn(nextSectionAnswers, question.id)) {
        nextSectionAnswers[question.id] = generatedValues[question.id as keyof typeof generatedValues];
        changed = true;
      }
    });

    if (changed) sections[section.id] = nextSectionAnswers;
  });

  return {
    questionnaire_id: questionnaire.id,
    sections,
  };
}

export function useProjectQuestionnaire({ project, questionnaire, researcher }: {
  project: ProjectContext;
  questionnaire: ProjectQuestionnaireResponse | null;
  researcher: { fullName: string; institution?: string | null; organizationalUnit?: string | null };
}) {
  const { saving, readOnly } = project;
  const { fullName, institution, organizationalUnit } = researcher;
  const [answers, setAnswers] = useState<QuestionnaireDraftAnswersInput | null>(null);
  const savedAnswers = project.session?.section_data._questionnaire;
  useEffect(() => {
    setAnswers((current) => {
      if (!questionnaire) return null;
      if (savedAnswers?.questionnaire_id === questionnaire.id) {
        return addGeneratedQuestionnaireAnswers(questionnaire, savedAnswers, {
          projectName: project.session?.title ?? project.title,
          openedAt: formatDocumentDate(project.session?.created_at),
          updatedAt: formatDocumentDate(project.session?.updated_at),
          updatedBy: fullName,
          institutionAndTeam: [institution, organizationalUnit].filter(Boolean).join(' · '),
        });
      }
      if (!project.id && current?.questionnaire_id === questionnaire.id) return current;
      return addGeneratedQuestionnaireAnswers(questionnaire, undefined, {
        projectName: project.session?.title ?? project.title,
        openedAt: formatDocumentDate(project.session?.created_at),
        updatedAt: formatDocumentDate(project.session?.updated_at),
        updatedBy: fullName,
        institutionAndTeam: [institution, organizationalUnit].filter(Boolean).join(' · '),
      });
    });
  }, [questionnaire?.id, questionnaire, project.id, project.title, project.session?.id,
    project.session?.created_at, project.session?.updated_at, savedAnswers, fullName, institution, organizationalUnit]);
  const initialSectionId = typeof project.session?.section_data._questionnaire_current_section === 'string'
    ? project.session.section_data._questionnaire_current_section
    : undefined;
  const initialItemId = typeof project.session?.section_data._questionnaire_current_item === 'string'
    ? project.session.section_data._questionnaire_current_item
    : undefined;
  const [activeIndex, setActiveIndex] = useState(0);
  const [visitedReferenceOverviews, setVisitedReferenceOverviews] = useState<ReadonlySet<string>>(() => new Set());

  useEffect(() => {
    if (!questionnaire) {
      setActiveIndex(0);
      return;
    }
    setActiveIndex(getQuestionnaireNavigationIndex(
      getQuestionnaireNavigationItems(questionnaire.definition_json),
      initialSectionId,
      initialItemId,
    ));
  }, [questionnaire?.id, initialSectionId, initialItemId]);

  useEffect(() => setVisitedReferenceOverviews(new Set()), [questionnaire?.id]);

  const navigationItems = questionnaire && answers
    ? getQuestionnaireNavigationView(questionnaire.definition_json, answers, visitedReferenceOverviews)
    : [];

  const stepItems = questionnaire
    ? getQuestionnaireNavigationItems(questionnaire.definition_json)
    : [];
  const stepNavigation = project.createNavigation({
    step: 'questionnaire',
    items: stepItems,
    activeIndex,
    getDraft: (entry) => ({
      ...(questionnaire && answers ? {
        _questionnaire: reconcileQuestionnaireAnswers(questionnaire.definition_json, answers),
      } : {}),
      ...(entry ? {
        _questionnaire_current_section: entry.section.id,
        _questionnaire_current_item: entry.item?.id ?? null,
      } : {}),
    }),
    onSelect: setActiveIndex,
    onBeforeSelect: (current, destination) => {
      if (current?.section.reference && !current.item && current !== destination) {
        setVisitedReferenceOverviews((visited) => new Set(visited).add(current.section.id));
      }
    },
    previousStep: project.steps[Math.max(0, project.activeStep - 1)]?.key ?? 'start',
    nextStep: 'project',
  });

  const props = questionnaire && answers ? {
    questionnaire,
    answers,
    saving,
    readOnly,
    onChange: setAnswers,
  } : null;
  const navigation = {
    ...stepNavigation,
    items: navigationItems,
  };

  return { props, navigation } satisfies ProjectStageResult<
    Pick<ProjectQuestionnaireProps, 'questionnaire' | 'answers' | 'saving' | 'readOnly' | 'onChange'> | null,
    typeof navigation
  >;
}
