import { niar } from "../../tokens/index";

export const listTextValueStyles = {
  fontWeight: niar.fontWeight.semibold,
  overflowWrap: "anywhere",
  whiteSpace: "pre-wrap",
};

export const listTextLayoutStyles = {
  flexDirection: "column",
  minWidth: 0,
  gap: niar.spacing["2xs"],
  gridTemplateColumns: `minmax(${niar.spacing["4xl"]}, 0.7fr) minmax(0, 1.3fr)`,
  width: "100%",
};

export const listTextLabelStyles = {
  minWidth: 0,
  overflowWrap: "anywhere",
  whiteSpace: "pre-wrap",
};
