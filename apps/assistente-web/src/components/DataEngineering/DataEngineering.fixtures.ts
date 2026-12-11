import type { ChatMessage } from '@niar/ui';
import type { ScriptValidationResult } from './DataEngineering.types';


export const syntheticDataNotice = 'Os conjuntos disponíveis usam dados sintéticos de demonstração. Apenas o esquema (tabelas e colunas) está disponível; as amostras são fictícias e servem apenas como referência.';
export const datasets = [
  { id: 'hospital', name: 'Conjunto de Saúde de Exemplo', description: 'Dados sintéticos de pacientes e atendimentos para explorar o esquema e planejar a análise.' },
  { id: 'primary', name: 'Oncologia BH (SUS)', description: 'Dados sintéticos de atendimentos oncológicos para explorar o esquema e planejar a análise.' },
];
export type DemoTable = {
  name: string; description: string;
  columns: Array<{ name: string; type: string; key: string; description: string }>;
  samples: Array<Record<string, string | number>>;
};
export const schemas: Record<string, DemoTable[]> = {
  hospital: [
    { name: 'patients', description: 'Dados demográficos sintéticos', columns: [
      { name: 'patient_id', type: 'integer', key: 'PK · NOT NULL', description: 'Identificador do paciente' },
      { name: 'birth_year', type: 'integer', key: '—', description: 'Ano de nascimento' },
      { name: 'sex', type: 'varchar', key: '—', description: 'Sexo registrado' },
    ], samples: [{ patient_id: 1001, birth_year: 1968, sex: 'F' }, { patient_id: 1002, birth_year: 1975, sex: 'M' }, { patient_id: 1003, birth_year: 1959, sex: 'F' }] },
    { name: 'encounters', description: 'Atendimentos sintéticos', columns: [
      { name: 'encounter_id', type: 'integer', key: 'PK · NOT NULL', description: 'Identificador do atendimento' },
      { name: 'patient_id', type: 'integer', key: 'FK · NOT NULL', description: 'Paciente vinculado ao atendimento' },
      { name: 'encounter_date', type: 'date', key: '—', description: 'Data do atendimento' },
      { name: 'diagnosis_code', type: 'varchar', key: '—', description: 'Código de diagnóstico' },
    ], samples: [{ encounter_id: 5001, patient_id: 1001, encounter_date: '2023-01-15', diagnosis_code: 'I10' }, { encounter_id: 5002, patient_id: 1002, encounter_date: '2023-02-20', diagnosis_code: 'E11.9' }] },
  ],
  primary: [{ name: 'oncology_encounters', description: 'Atendimentos oncológicos sintéticos', columns: [
    { name: 'encounter_id', type: 'integer', key: 'PK · NOT NULL', description: 'Identificador do atendimento' },
    { name: 'diagnosis_code', type: 'varchar', key: '—', description: 'Código de diagnóstico' },
  ], samples: [{ encounter_id: 6001, diagnosis_code: 'C50' }, { encounter_id: 6002, diagnosis_code: 'C34' }] }],
};
export const exampleScript = `# Exemplo local com dados sintéticos. Não executado nesta prévia.
import os
import pandas as pd
from sqlalchemy import create_engine


def main():
    engine = create_engine(os.environ["DATABASE_URL"])

    patients = pd.read_sql_query(
        "SELECT patient_id, birth_year, sex FROM patients",
        engine,
    )
    encounters = pd.read_sql_query(
        "SELECT patient_id, diagnosis_code FROM encounters",
        engine,
    )

    cohort = patients.merge(encounters, on="patient_id")
    cohort = cohort[cohort["diagnosis_code"].str.startswith("I")]
    cohort = cohort.drop_duplicates()
    cohort.to_csv("coorte.csv", index=False)


if __name__ == "__main__":
    main()
`;
export const formatVersionDate = (value: string) => new Date(value).toLocaleString('pt-BR', {
  day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
});
export const validationFixtures: Record<'success' | 'failure', ScriptValidationResult> = {
  success: { syntax_ok: true, safety_ok: true, lint_ok: true, valid: true, issues: [] },
  failure: { syntax_ok: true, safety_ok: false, lint_ok: false, valid: false, issues: ['Exemplo: operação não permitida no ambiente seguro.', 'Exemplo: revisar nomes e imports não utilizados.'] },
};
export async function getPlanningMessageFixture(fail: boolean): Promise<ChatMessage> {
  await new Promise((resolve) => setTimeout(resolve, 650));
  if (fail) throw new Error('Falha simulada no planejamento. Tente enviar novamente.');
  return {
    id: `demo-${Date.now()}`,
    role: 'assistant',
    content: 'Exemplo de planejamento: podemos unir patients e encounters por patient_id, selecionar os diagnósticos e revisar os registros duplicados. Você quer manter uma linha por paciente ou uma linha por atendimento?',
  };
}
