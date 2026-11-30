import './Project.scss';
import { useState } from 'react';
import { Alert, Button, Card, PageIntro, Stepper } from '@niar/ui';
import { useNavigate } from 'react-router-dom';
import { newAssistantRoute } from '../../routes/assistant-routes';

const PROJECT_STEPS = [
  'Início',
  'Formulário FIAR',
  'Projeto de pesquisa',
  'Revisão',
  'Engenharia de dados',
] as const;

export function Project() {
  const navigate = useNavigate();
  const [activeStep, setActiveStep] = useState(0);
  const lastStep = activeStep === PROJECT_STEPS.length - 1;

  const goBack = () => {
    if (activeStep === 0) navigate(newAssistantRoute('/projetos'));
    else setActiveStep((step) => step - 1);
  };

  return <div className="assistant-next-page">
    <PageIntro title="Novo projeto" description="Estruture seu projeto de pesquisa com o apoio do assistente." />
    <div className="assistant-next-project-stepper">
      <Stepper
        variant="clickable"
        aria-label="Etapas do projeto"
        steps={PROJECT_STEPS.map((label) => ({ label, controls: 'assistant-next-project-step' }))}
        activeStep={activeStep}
        onStepChange={setActiveStep}
      />
    </div>
    <Card variant="outlined">
      <section id="assistant-next-project-step" aria-label={PROJECT_STEPS[activeStep]} aria-live="polite">
        <PageIntro title={PROJECT_STEPS[activeStep]} aria-level={2} />
        <Alert severity="info">Esta etapa está em desenvolvimento.</Alert>
      </section>
    </Card>
    <div className="assistant-next-project-navigation">
      <Button variant="outlined" onClick={goBack}>Voltar</Button>
      <Button variant="contained" disabled={lastStep} onClick={() => setActiveStep((step) => Math.min(step + 1, PROJECT_STEPS.length - 1))}>Próximo</Button>
    </div>
  </div>;
}
