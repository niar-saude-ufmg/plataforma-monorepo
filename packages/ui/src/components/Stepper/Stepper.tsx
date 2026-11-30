import MuiStepper from "@mui/material/Stepper";
import Step from "@mui/material/Step";
import StepButton from "@mui/material/StepButton";
import StepLabel from "@mui/material/StepLabel";
import StepContent from "@mui/material/StepContent";
import Typography from "@mui/material/Typography";
import { clickableStepperStyles } from "./Stepper.styles";

export type StepOption = {
  label: string;
  description?: string;
  completed?: boolean;
  disabled?: boolean;
  /** ID do painel de conteúdo controlado pela etapa clicável. */
  controls?: string;
};
export type StepperProps = {
  steps: readonly (string | StepOption)[];
  activeStep?: number;
  orientation?: "horizontal" | "vertical";
  variant?: "default" | "clickable";
  "aria-label"?: string;
  onStepChange?: (step: number) => void;
};

export function Stepper({
  steps,
  activeStep = 0,
  orientation = "horizontal",
  variant = "default",
  "aria-label": ariaLabel,
  onStepChange,
}: StepperProps) {
  const clickable = variant === "clickable";
  return (
    <MuiStepper
      activeStep={activeStep}
      orientation={orientation}
      alternativeLabel={false}
      nonLinear={clickable}
      aria-label={ariaLabel}
      sx={clickable ? clickableStepperStyles : undefined}
    >
      {steps.map((step, index) => {
        const option = typeof step === "string" ? { label: step } : step;
        const label = (
          <StepLabel
            optional={
              option.description && (clickable || orientation === "horizontal") ? (
                <Typography component="span" variant="caption" sx={{ display: "block" }}>
                  {option.description}
                </Typography>
              ) : undefined
            }
          >
            {option.label}
          </StepLabel>
        );
        return (
          <Step
            key={index}
            completed={clickable ? option.completed ?? false : option.completed}
            disabled={option.disabled}
          >
            {clickable ? (
              <StepButton
                optional={option.description ? (
                  <Typography component="span" variant="caption" sx={{ display: "block" }}>
                    {option.description}
                  </Typography>
                ) : undefined}
                onClick={() => onStepChange?.(index)}
                aria-controls={option.controls}
                aria-current={index === activeStep ? "step" : undefined}
              >
                {label}
              </StepButton>
            ) : label}
            {!clickable && orientation === "vertical" && option.description && (
              <StepContent>
                <Typography variant="body2" color="text.secondary">
                  {option.description}
                </Typography>
              </StepContent>
            )}
          </Step>
        );
      })}
    </MuiStepper>
  );
}
