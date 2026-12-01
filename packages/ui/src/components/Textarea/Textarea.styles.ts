import type { SxProps, Theme } from "@mui/material/styles";
import { typographyStyle } from "../../tokens";

export const codeTextareaStyles: SxProps<Theme> = {
  "& .MuiInputBase-input": {
    ...typographyStyle("code"),
    tabSize: 4,
    whiteSpace: "pre-wrap",
    overflowWrap: "anywhere",
  },
};
