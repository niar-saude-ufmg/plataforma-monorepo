export const DATA_ENGINEERING_STEPS = [
  'selection',
  'exploration',
  'planning',
  'script',
  'validation',
  'submission',
] as const;

export type DataEngineeringStep = (typeof DATA_ENGINEERING_STEPS)[number];

