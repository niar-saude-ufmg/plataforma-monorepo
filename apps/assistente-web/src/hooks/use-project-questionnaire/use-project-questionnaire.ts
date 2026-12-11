import { reconcileQuestionnaireAnswers } from '@niar/shared';
import type { ProjectQuestionnaireResponse, QuestionnaireDraftAnswersInput } from '@niar/contracts';
import { useEffect, useState } from 'react';
import type { ProjectContext, ProjectStageResult } from '../use-project/use-project.types';
import type { ProjectQuestionnaireProps } from '../../components/ProjectQuestionnaire/ProjectQuestionnaire';
import {
  getQuestionnaireNavigationIndex,
  getQuestionnaireNavigationItems,
  getQuestionnaireNavigationView,
} from './use-project-questionnaire.steps';

export function useProjectQuestionnaire({ project, questionnaire }: {
  project: ProjectContext;
  questionnaire: ProjectQuestionnaireResponse | null;
}) {
  const { saving, readOnly } = project;
  const [answers, setAnswers] = useState<QuestionnaireDraftAnswersInput | null>(null);
  useEffect(() => {
    setAnswers((current) => {
      if (!questionnaire) return null;
      if (!project.id && current?.questionnaire_id === questionnaire.id) return current;
      return project.session?.section_data._questionnaire ?? { questionnaire_id: questionnaire.id, sections: {} };
    });
  }, [questionnaire?.id, project.session?.id]);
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
