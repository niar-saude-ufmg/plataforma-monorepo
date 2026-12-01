import { alpha } from "@mui/material/styles";
import type { SxProps, Theme } from "@mui/material/styles";
import { niar } from "../../tokens";

export const clickableStepperStyles: SxProps<Theme> = {
  minWidth: 0,
  "&.MuiStepper-horizontal": { overflowX: "auto", padding: niar.spacing.xs },
  "& .MuiStep-root": { minWidth: 0 },
  "& .MuiStepButton-root": {
    boxSizing: "border-box",
    margin: 0,
    padding: niar.spacing.sm,
    borderRadius: niar.radius.small,
    textAlign: "left",
    justifyContent: "flex-start",
    "&:hover": { backgroundColor: alpha(niar.colors.action.secondary, 0.08) },
    "&.Mui-focusVisible": {
      outline: `${niar.borderWidth.focus} solid ${niar.colors.action.secondary}`,
      outlineOffset: 0,
    },
  },
  "& .MuiStepLabel-root": { alignItems: "center", padding: 0 },
  "& .MuiStepLabel-label": {
    color: niar.colors.text.subtitle,
    "&.Mui-active, &.Mui-completed": { color: niar.colors.text.subtitle },
  },
  "& .MuiStepIcon-root": {
    color: niar.colors.action.primary,
    "&.Mui-active, &.Mui-completed": { color: niar.colors.action.secondary },
  },
  "& .MuiStepLabel-labelContainer": { minWidth: 0, overflowWrap: "anywhere" },
  "& .MuiStepButton-root.Mui-disabled": { opacity: 0.38 },
  "&.MuiStepper-vertical .MuiStepButton-root": { width: "100%" },
};
