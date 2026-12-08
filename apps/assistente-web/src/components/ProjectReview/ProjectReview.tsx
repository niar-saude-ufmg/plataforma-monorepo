import { useEffect, useRef, useState } from 'react';
import type { QuestionnaireDefinition, QuestionnaireDraftAnswersInput } from '@niar/contracts';
import { Alert, Button, Card, PageIntro } from '@niar/ui';
import { VerificationResults, type VerificationResult } from '../VerificationResults';
import { getQuestionnaireProgress } from './questionnaire-progress';
import { PREVIEW_CHECKLIST, toVerificationResults } from './verification.fixtures';
import './ProjectReview.scss';

export type ProjectReviewQuestionnaire = {
  definition: QuestionnaireDefinition;
  answers: QuestionnaireDraftAnswersInput | null;
};

export type ProjectReviewProps = {
  /** Presente apenas quando a etapa do formulário faz parte do projeto. */
  onReviewQuestionnaire?: () => void;
  onReviewProject?: () => void;
  questionnaire?: ProjectReviewQuestionnaire | null;
  /** Sem texto nas seções não há o que verificar. */
  hasProjectContent?: boolean;
  disabled?: boolean;
};

type CheckStatus = 'idle' | 'pending' | 'succeeded' | 'failed';

/** Tempo da verificação simulada enquanto a integração não existe. */
const PREVIEW_CHECK_DELAY = 800;

const RUN_LABELS: Record<CheckStatus, string> = {
  idle: 'Executar lista de verificação',
  pending: 'Executando lista...',
  succeeded: 'Executar novamente',
  failed: 'Tentar novamente',
};

const RESULT_STATUS_LABELS = { passed: 'Atendido', warning: 'Pendente', failed: 'Pendente' } as const;

export function ProjectReview({
  onReviewQuestionnaire, onReviewProject, questionnaire = null,
  hasProjectContent = false, disabled = false,
}: ProjectReviewProps) {
  const [status, setStatus] = useState<CheckStatus>('idle');
  const [results, setResults] = useState<VerificationResult[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const runChecklist = () => {
    if (timer.current) clearTimeout(timer.current);
    setResults([]);
    if (!hasProjectContent) {
      setStatus('failed');
      return;
    }
    setStatus('pending');
    timer.current = setTimeout(() => {
      setResults(toVerificationResults(PREVIEW_CHECKLIST));
      setStatus('succeeded');
    }, PREVIEW_CHECK_DELAY);
  };

  const progress = questionnaire ? getQuestionnaireProgress(questionnaire.definition, questionnaire.answers) : null;
  const passed = results.filter((result) => result.status === 'passed').length;

  return <>
    <PageIntro title="Revisão" aria-level={2}
      description="Confira o formulário FIAR e o projeto de pesquisa antes de avançar para a engenharia de dados." />

    {onReviewQuestionnaire && <Card variant="outlined" className="project-review__card">
      <h3 className="project-review__title">Formulário FIAR</h3>
      <p className="project-review__text">Confira as respostas do formulário de entrada e complete os itens pendentes.</p>
      {progress && (progress.pending.length > 0
        ? <Alert severity="warning">Seções sem resposta: {progress.pending.join('; ')}.</Alert>
        : <Alert severity="success">Todas as seções do formulário têm resposta.</Alert>)}
      <div className="project-review__actions">
        <Button variant="outlined" disabled={disabled} onClick={onReviewQuestionnaire}>Revisar formulário</Button>
      </div>
    </Card>}

    <Card variant="outlined" className="project-review__card">
      <h3 className="project-review__title">Projeto de pesquisa</h3>
      <p className="project-review__text">Confira o texto das seções, incluindo o conteúdo importado e as sugestões aplicadas pelo assistente.</p>
      {!hasProjectContent && <Alert severity="warning">Nenhuma seção do projeto tem texto até aqui.</Alert>}

      <div className="project-review__actions">
        {onReviewProject && <Button variant="outlined" disabled={disabled} onClick={onReviewProject}>Revisar projeto</Button>}
        <Button variant="contained" disabled={disabled || status === 'pending'} onClick={runChecklist}>
          {RUN_LABELS[status]}
        </Button>
      </div>

      {status === 'idle' && <p className="project-review__hint">Execute a lista de verificação para revisar o projeto.</p>}

      {status === 'pending' && <Alert severity="info" role="status">
        <strong>Verificando o projeto...</strong><br />Aguarde enquanto analisamos as seções salvas.
      </Alert>}

      {status === 'succeeded' && <VerificationResults title="Resultado da verificação" items={results}
        description={`${passed} critérios atendidos · ${results.length - passed} pendentes`}
        statusLabels={RESULT_STATUS_LABELS} />}

      {status === 'failed' && <Alert severity="error">
        <strong>Não foi possível executar a verificação.</strong><br />
        Adicione o texto das seções na etapa Projeto de pesquisa e execute novamente.
      </Alert>}
    </Card>
  </>;
}
