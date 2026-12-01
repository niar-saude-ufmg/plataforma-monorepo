import TextField, { type TextFieldProps } from "@mui/material/TextField";
import { forwardRef } from "react";
import { codeTextareaStyles } from "./Textarea.styles";

export type TextareaProps = Omit<
  TextFieldProps<"outlined">,
  "variant" | "size" | "type" | "select"
> & {
  mode?: "text" | "code";
};

export const Textarea = forwardRef<HTMLDivElement, TextareaProps>(
  function Textarea({ mode = "text", sx, slotProps, minRows = 4, rows, ...props }, ref) {
    return (
      <TextField
        {...props}
        ref={ref}
        variant="outlined"
        multiline
        rows={rows}
        minRows={rows === undefined ? minRows : undefined}
        sx={[
          ...(mode === "code" ? [codeTextareaStyles] : []),
          ...(Array.isArray(sx) ? sx : sx ? [sx] : []),
        ]}
        slotProps={mode === "code" ? {
          ...slotProps,
          htmlInput: (ownerState) => ({
            ...(typeof slotProps?.htmlInput === "function" ? slotProps.htmlInput(ownerState) : slotProps?.htmlInput),
            spellCheck: false,
            autoCorrect: "off",
            autoCapitalize: "off",
          }),
        } : slotProps}
      />
    );
  },
);
