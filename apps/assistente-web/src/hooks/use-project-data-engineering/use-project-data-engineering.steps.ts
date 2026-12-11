export const DATA_ENGINEERING_STEPS = [
  'Selecionar conjunto',
  'Explorar dados',
  'Planejamento',
  'Script',
  'Validação',
  'Submissão',
] as const;

export type DataEngineeringStep = (typeof DATA_ENGINEERING_STEPS)[number];

