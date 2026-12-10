import type { WritingPreview } from '../../components/ProjectWriting/ProjectWriting.types';

export type ProjectWritingStepState = {
  activeIndex: number;
};

export function getProjectWritingStepState(preview: WritingPreview): ProjectWritingStepState {
  const activeIndex = Math.max(0, preview.sections.findIndex(({ key }) => key === preview.activeSectionKey));
  return { activeIndex };
}
