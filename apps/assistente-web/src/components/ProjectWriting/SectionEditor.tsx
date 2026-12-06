import { Textarea } from "@niar/ui";

export type SectionEditorProps = {
  value: string;
  onChange: (value: string) => void;
};

export function SectionEditor({ value, onChange }: SectionEditorProps) {
  return (
    <Textarea
      label="Escreva ou edite esta seção"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      fullWidth={true}
      minRows={20}
    />
  );
}
