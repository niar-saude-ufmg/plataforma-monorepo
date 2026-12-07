import { useRef, useState } from 'react';
import type { DraftPreview } from '../../components/ProjectWriting/ProjectWriting.types';

export function useProjectWritingGeneration(generate: (key: string) => Promise<string>) {
  const pending = useRef(new Set<string>());
  const [generating, setGenerating] = useState<Record<string, boolean>>({});
  const [generationErrors, setGenerationErrors] = useState<Record<string, string>>({});
  const [drafts, setDrafts] = useState<NonNullable<DraftPreview>[]>([]);
  const dismissDraftPreview = () => setDrafts((current) => current.slice(1));

  const generateDraft = async (sectionKey: string, sectionLabel: string) => {
    if (pending.current.has(sectionKey)) return;
    pending.current.add(sectionKey);
    setGenerating((current) => ({ ...current, [sectionKey]: true }));
    setGenerationErrors((current) => ({ ...current, [sectionKey]: '' }));
    try {
      const content = await generate(sectionKey);
      setDrafts((current) => [...current, { sectionKey, sectionLabel, content }]);
    } catch (error) {
      setGenerationErrors((current) => ({ ...current, [sectionKey]: error instanceof Error ? error.message : 'Não foi possível gerar a sugestão.' }));
    } finally {
      pending.current.delete(sectionKey);
      setGenerating((current) => ({ ...current, [sectionKey]: false }));
    }
  };

  return { generating, generationErrors, draftPreview: drafts[0] ?? null, dismissDraftPreview, generateDraft };
}
