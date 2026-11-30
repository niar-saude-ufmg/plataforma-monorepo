import './Project.scss';
import { useEffect, useState } from 'react';
import { Alert, Button, Card, PageIntro, Stepper } from '@niar/ui';
import { useNavigate } from 'react-router-dom';
import { newAssistantRoute } from '../../routes/assistant-routes';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { getActiveProjectQuestionnaire } from '../../store/projects/projects.api';
import { selectActiveProjectQuestionnaire, selectProjectQuestionnaireOperation } from '../../store/projects/projects.selectors';

const PROJECT_STEPS = [
  { key: 'start', label: 'Início' },
  { key: 'questionnaire', label: 'Formulário FIAR' },
  { key: 'project', label: 'Projeto de pesquisa' },
  { key: 'review', label: 'Revisão' },
  { key: 'data_engineering', label: 'Engenharia de dados' },
] as const;

type ProjectStep = (typeof PROJECT_STEPS)[number]['key'];

export function Project() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const questionnaire = useAppSelector(selectActiveProjectQuestionnaire);
  const operation = useAppSelector(selectProjectQuestionnaireOperation);
  const [activeKey, setActiveKey] = useState<ProjectStep>('start');
  useEffect(() => { void dispatch(getActiveProjectQuestionnaire()); }, [dispatch]);

  const loading = operation.status === 'idle' || operation.status === 'pending';
  const ready = operation.status === 'succeeded';
  const includeQuestionnaire = ready && questionnaire?.is_active === true
    && questionnaire.use_in_project === true && Boolean(questionnaire.published_at);
  const steps = PROJECT_STEPS.filter(({ key }) => key !== 'questionnaire' || includeQuestionnaire);
  const activeStep = Math.max(0, steps.findIndex(({ key }) => key === activeKey));
  const currentStep = steps[activeStep];
  const lastStep = activeStep === steps.length - 1;

  const goBack = () => {
    if (activeStep === 0) navigate(newAssistantRoute('/projetos'));
    else setActiveKey(steps[activeStep - 1].key);
  };

  return <div className="assistant-next-page">
    <PageIntro title="Novo projeto" description="Estruture seu projeto de pesquisa com o apoio do assistente." />
    <div className="assistant-next-project-stepper">
      <Stepper
        variant="clickable"
        aria-label="Etapas do projeto"
        steps={steps.map(({ label }) => ({ label, controls: 'assistant-next-project-step', disabled: !ready }))}
        activeStep={activeStep}
        onStepChange={(index) => setActiveKey(steps[index].key)}
      />
    </div>
    <Card variant="outlined">
      <section id="assistant-next-project-step" aria-label={currentStep.label} aria-live="polite" aria-busy={loading}>
        <PageIntro title={currentStep.label} aria-level={2} />
        {loading ? <p role="status">Consultando o formulário do projeto...</p>
          : operation.status === 'failed'
            ? <Alert severity="error" action={<Button size="small" onClick={() => { void dispatch(getActiveProjectQuestionnaire()); }}>Tentar novamente</Button>}>{operation.error?.message}</Alert>
            : <Alert severity="info">Esta etapa está em desenvolvimento.</Alert>}
      </section>
    </Card>
    <div className="assistant-next-project-navigation">
      <Button variant="outlined" onClick={goBack}>Voltar</Button>
      <Button variant="contained" disabled={!ready || lastStep} onClick={() => setActiveKey(steps[Math.min(activeStep + 1, steps.length - 1)].key)}>Próximo</Button>
    </div>
  </div>;
}
