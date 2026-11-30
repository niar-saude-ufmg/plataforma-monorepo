import { useId, type ReactNode } from 'react';
import { Stepper, type StepperProps } from '@niar/ui';
import './AssistantStepLayout.scss';

export type AssistantStepLayoutProps = {
  steps: StepperProps['steps']; activeStep: number; onStepChange: (step: number) => void;
  children: ReactNode; actions?: ReactNode; navigationLabel: string; currentItemLabel?: string;
};

export function AssistantStepLayout({ steps, activeStep, onStepChange, children, actions, navigationLabel, currentItemLabel }: AssistantStepLayoutProps) {
  const panelId = useId();
  return <div className="assistant-step-layout">
    <nav aria-label={navigationLabel} className="assistant-step-layout__navigation">
      <p className="assistant-step-layout__title">{navigationLabel}</p>
      {currentItemLabel && <p className="assistant-step-layout__current">{currentItemLabel}</p>}
      <Stepper variant="clickable" orientation="vertical" activeStep={activeStep} onStepChange={onStepChange}
        aria-label={navigationLabel} steps={steps.map((step) => ({ ...(typeof step === 'string' ? { label: step } : step), controls: panelId }))} />
    </nav>
    <div className="assistant-step-layout__body">
      <div id={panelId}>{children}</div>
      {actions && <div className="assistant-step-layout__actions">{actions}</div>}
    </div>
  </div>;
}
