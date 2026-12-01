import { Alert, Button, PageIntro } from '@niar/ui';

export type ProjectReviewProps = {
  onReviewQuestionnaire?: () => void;
  disabled?: boolean;
};

export function ProjectReview({ onReviewQuestionnaire, disabled = false }: ProjectReviewProps) {
  return <>
    <PageIntro title="Revisão" aria-level={2} />
    <Alert severity="info">Esta etapa está em desenvolvimento.</Alert>
    {onReviewQuestionnaire && <Button variant="outlined" disabled={disabled} onClick={onReviewQuestionnaire}>Revisar formulário</Button>}
  </>;
}
