import { Button } from '@niar/ui';
import './StepNavigation.scss';

export type StepNavigationProps = {
  onBack: () => void;
  onNext: () => void;
  onSaveAndExit?: () => void;
  onExit?: () => void;
  backLabel?: string;
  exitLabel?: string;
  nextLabel?: string;
  nextDescription?: string;
  disabled?: boolean;
  nextDisabled?: boolean;
};

export function StepNavigation({ onBack, onNext, onSaveAndExit, onExit, backLabel = 'Voltar', exitLabel, nextLabel = 'Próximo', nextDescription, disabled = false, nextDisabled = false }: StepNavigationProps) {
  return <div className="step-navigation">
    {nextDescription && <p className="step-navigation__description">{nextDescription}</p>}
    <div className="step-navigation__buttons">
      <Button variant="outlined" disabled={disabled} onClick={onBack}>{backLabel}</Button>
      <div className="step-navigation__forward">
        {(onExit || onSaveAndExit) && <Button variant="outlined" disabled={disabled} onClick={onExit ?? onSaveAndExit}>{exitLabel ?? (onExit ? 'Sair' : 'Salvar e sair')}</Button>}
        <Button variant="contained" disabled={disabled || nextDisabled} onClick={onNext}>{nextLabel}</Button>
      </div>
    </div>
  </div>;
}
