BEGIN;

CREATE SCHEMA IF NOT EXISTS shared;
CREATE SCHEMA IF NOT EXISTS assistant;
CREATE SCHEMA IF NOT EXISTS admin;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_type t
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE t.typname = 'user_role' AND n.nspname = 'shared'
  ) THEN
    CREATE TYPE shared.user_role AS ENUM ('researcher', 'admin', 'committee', 'auditor');
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_type t
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE t.typname = 'user_account_status' AND n.nspname = 'shared'
  ) THEN
    CREATE TYPE shared.user_account_status AS ENUM (
      'pending',
      'active',
      'rejected',
      'disabled'
    );
  END IF;
END $$;

ALTER TYPE shared.user_role ADD VALUE IF NOT EXISTS 'committee';
-- Compatibilidade de leitura; auditor não recebe acesso ao fluxo atual.
ALTER TYPE shared.user_role ADD VALUE IF NOT EXISTS 'auditor';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_type t
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE t.typname = 'wizard_type' AND n.nspname = 'assistant'
  ) THEN
    CREATE TYPE assistant.wizard_type AS ENUM ('project_doc', 'data_clean');
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS shared.users (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  full_name VARCHAR(255) NOT NULL,
  hashed_password VARCHAR(255) NOT NULL,
  role shared.user_role NOT NULL DEFAULT 'researcher',
  account_status shared.user_account_status NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE shared.users
  ADD COLUMN IF NOT EXISTS account_status shared.user_account_status;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'shared' AND table_name = 'users'
      AND column_name = 'is_active'
  ) THEN
    UPDATE shared.users
    SET account_status = CASE
      WHEN is_active THEN 'active'::shared.user_account_status
      ELSE 'disabled'::shared.user_account_status
    END
    WHERE account_status IS NULL;

    ALTER TABLE shared.users DROP COLUMN is_active;
  END IF;
END $$;

UPDATE shared.users
SET account_status = 'active'::shared.user_account_status
WHERE account_status IS NULL;

ALTER TABLE shared.users
  ALTER COLUMN account_status SET DEFAULT 'pending',
  ALTER COLUMN account_status SET NOT NULL;

CREATE INDEX IF NOT EXISTS idx_shared_users_email ON shared.users (email);

CREATE TABLE IF NOT EXISTS shared.user_profiles (
  user_id INTEGER PRIMARY KEY REFERENCES shared.users(id) ON DELETE CASCADE,
  phone VARCHAR(50),
  institution VARCHAR(255),
  organizational_unit VARCHAR(255),
  contact_address TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS shared.user_auth_evaluations (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES shared.users(id) ON DELETE CASCADE,
  status shared.user_account_status NOT NULL,
  justification TEXT,
  evaluated_by_user_id INTEGER REFERENCES shared.users(id) ON DELETE SET NULL,
  evaluated_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_shared_user_auth_evaluations_user_id
  ON shared.user_auth_evaluations (user_id);

CREATE TABLE IF NOT EXISTS shared.app_settings (
  key VARCHAR(100) PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS shared.datasets (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name VARCHAR(255) NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS shared.catalog_tables (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  dataset_id INTEGER NOT NULL REFERENCES shared.datasets(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  sample_rows TEXT NOT NULL DEFAULT '[]',
  CONSTRAINT uq_shared_table_dataset_name UNIQUE (dataset_id, name)
);

CREATE TABLE IF NOT EXISTS shared.catalog_columns (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  table_id INTEGER NOT NULL REFERENCES shared.catalog_tables(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  data_type VARCHAR(100) NOT NULL,
  nullable BOOLEAN NOT NULL DEFAULT TRUE,
  is_primary_key BOOLEAN NOT NULL DEFAULT FALSE,
  is_foreign_key BOOLEAN NOT NULL DEFAULT FALSE,
  description TEXT NOT NULL DEFAULT '',
  valid_values TEXT NOT NULL DEFAULT '',
  coding_notes TEXT NOT NULL DEFAULT '',
  is_phi BOOLEAN NOT NULL DEFAULT FALSE,
  notes TEXT NOT NULL DEFAULT '',
  CONSTRAINT uq_shared_column_table_name UNIQUE (table_id, name)
);

CREATE TABLE IF NOT EXISTS shared.table_relationships (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  from_table_id INTEGER NOT NULL REFERENCES shared.catalog_tables(id) ON DELETE CASCADE,
  to_table_id INTEGER NOT NULL REFERENCES shared.catalog_tables(id) ON DELETE CASCADE,
  from_column VARCHAR(255) NOT NULL,
  to_column VARCHAR(255) NOT NULL,
  relationship_type VARCHAR(50) NOT NULL DEFAULT 'many_to_one',
  description TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS assistant.wizard_sessions (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES shared.users(id) ON DELETE CASCADE,
  wizard_type assistant.wizard_type NOT NULL,
  current_step VARCHAR(50) NOT NULL,
  title VARCHAR(255) NOT NULL DEFAULT 'Untitled',
  dataset_id INTEGER NULL REFERENCES shared.datasets(id),
  linked_project_id INTEGER NULL REFERENCES assistant.wizard_sessions(id),
  section_data TEXT NOT NULL DEFAULT '{}',
  script_content TEXT NOT NULL DEFAULT '',
  validation_result TEXT NOT NULL DEFAULT '{}',
  quality_checklist TEXT NOT NULL DEFAULT '{}',
  llm_model_used VARCHAR(100) NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS assistant.chat_messages (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  session_id INTEGER NOT NULL REFERENCES assistant.wizard_sessions(id) ON DELETE CASCADE,
  role VARCHAR(20) NOT NULL,
  content TEXT NOT NULL,
  channel VARCHAR(20) NOT NULL DEFAULT 'intake',
  section_key VARCHAR(50) NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS assistant.export_artifacts (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  session_id INTEGER NOT NULL REFERENCES assistant.wizard_sessions(id) ON DELETE CASCADE,
  filename VARCHAR(255) NOT NULL,
  file_path VARCHAR(500) NOT NULL,
  artifact_type VARCHAR(50) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS assistant.cleaning_versions (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  session_id INTEGER NOT NULL REFERENCES assistant.wizard_sessions(id) ON DELETE CASCADE,
  version_number INTEGER NOT NULL,
  label VARCHAR(255) NOT NULL DEFAULT '',
  script_content TEXT NOT NULL DEFAULT '',
  validation_result TEXT NOT NULL DEFAULT '{}',
  messages_snapshot TEXT NOT NULL DEFAULT '[]',
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_assistant_cleaning_version UNIQUE (session_id, version_number)
);

CREATE TABLE IF NOT EXISTS shared.audit_logs (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id INTEGER NULL REFERENCES shared.users(id),
  action VARCHAR(100) NOT NULL,
  resource_type VARCHAR(100) NOT NULL DEFAULT '',
  resource_id VARCHAR(100) NOT NULL DEFAULT '',
  details TEXT NOT NULL DEFAULT '',
  ip_address VARCHAR(50) NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_type t
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE t.typname = 'project_status' AND n.nspname = 'shared'
  ) THEN
    CREATE TYPE shared.project_status AS ENUM (
      'submitted_to_committee',
      'under_review',
      'needs_changes',
      'approved',
      'rejected',
      'resubmitted_to_committee'
    );
  END IF;
END $$;

ALTER TYPE shared.project_status ADD VALUE IF NOT EXISTS 'resubmitted_to_committee';
ALTER TYPE shared.project_status ADD VALUE IF NOT EXISTS 'submitted_for_review';
ALTER TYPE shared.project_status ADD VALUE IF NOT EXISTS 'approved_to_schedule';
ALTER TYPE shared.project_status ADD VALUE IF NOT EXISTS 'rejected_to_safe_room';
ALTER TYPE shared.project_status ADD VALUE IF NOT EXISTS 'resubmitted_for_review';
ALTER TYPE shared.project_status ADD VALUE IF NOT EXISTS 'scheduled_for_safe_room';
ALTER TYPE shared.project_status ADD VALUE IF NOT EXISTS 'approved_for_safe_room';
ALTER TYPE shared.project_status ADD VALUE IF NOT EXISTS 'under_safe_room';
ALTER TYPE shared.project_status ADD VALUE IF NOT EXISTS 'report_submitted';
ALTER TYPE shared.project_status ADD VALUE IF NOT EXISTS 'report_under_review';
ALTER TYPE shared.project_status ADD VALUE IF NOT EXISTS 'safe_room_reuse_requested';
ALTER TYPE shared.project_status ADD VALUE IF NOT EXISTS 'rescheduled_for_safe_room';
ALTER TYPE shared.project_status ADD VALUE IF NOT EXISTS 'reapproved_for_safe_room';
ALTER TYPE shared.project_status ADD VALUE IF NOT EXISTS 'report_resubmitted';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_type t
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE t.typname = 'evaluation_status' AND n.nspname = 'admin'
  ) THEN
    CREATE TYPE admin.evaluation_status AS ENUM (
      'to_review',
      'project_approved',
      'project_rejected',
      'project_changes_requested',
      'report_approved',
      'report_rejected',
      'report_changes_requested',
      'sent_to_committee',
      'approved_by_committee',
      'rejected_by_committee',
      'needs_changes_by_committee',
      'needs_changes',
      'approved',
      'rejected'
    );
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_type t
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE t.typname = 'certification_decision' AND n.nspname = 'admin'
  ) THEN
    CREATE TYPE admin.certification_decision AS ENUM ('granted', 'not_granted');
  END IF;
END $$;

ALTER TYPE admin.evaluation_status ADD VALUE IF NOT EXISTS 'to_review';
ALTER TYPE admin.evaluation_status ADD VALUE IF NOT EXISTS 'project_approved';
ALTER TYPE admin.evaluation_status ADD VALUE IF NOT EXISTS 'project_rejected';
ALTER TYPE admin.evaluation_status ADD VALUE IF NOT EXISTS 'project_changes_requested';
ALTER TYPE admin.evaluation_status ADD VALUE IF NOT EXISTS 'report_approved';
ALTER TYPE admin.evaluation_status ADD VALUE IF NOT EXISTS 'report_rejected';
ALTER TYPE admin.evaluation_status ADD VALUE IF NOT EXISTS 'report_changes_requested';

-- Mantém os pareceres históricos legíveis, sem alterar as decisões originais.
ALTER TYPE admin.evaluation_status ADD VALUE IF NOT EXISTS 'sent_to_committee';
ALTER TYPE admin.evaluation_status ADD VALUE IF NOT EXISTS 'approved_by_committee';
ALTER TYPE admin.evaluation_status ADD VALUE IF NOT EXISTS 'rejected_by_committee';
ALTER TYPE admin.evaluation_status ADD VALUE IF NOT EXISTS 'needs_changes_by_committee';
ALTER TYPE admin.evaluation_status ADD VALUE IF NOT EXISTS 'needs_changes';
ALTER TYPE admin.evaluation_status ADD VALUE IF NOT EXISTS 'approved';
ALTER TYPE admin.evaluation_status ADD VALUE IF NOT EXISTS 'rejected';

CREATE TABLE IF NOT EXISTS admin.projects (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  owner_user_id INTEGER NOT NULL REFERENCES shared.users(id) ON DELETE RESTRICT,
  title VARCHAR(255) NOT NULL,
  submitted_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


CREATE TABLE IF NOT EXISTS admin.questionnaires (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  questionnaire_key VARCHAR(100) NOT NULL,
  version INTEGER NOT NULL CHECK (version > 0),
  title VARCHAR(255) NOT NULL,
  definition_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT FALSE,
  published_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_admin_questionnaires_key_version
    UNIQUE (questionnaire_key, version)
);

CREATE INDEX IF NOT EXISTS idx_admin_questionnaires_active
  ON admin.questionnaires (is_active);

CREATE UNIQUE INDEX IF NOT EXISTS uq_admin_questionnaires_active_key
  ON admin.questionnaires (questionnaire_key) WHERE is_active;

-- Uma única versão ativa pode fornecer a etapa de formulário do projeto.
CREATE UNIQUE INDEX IF NOT EXISTS uq_admin_questionnaires_active_project_form
  ON admin.questionnaires ((TRUE))
  WHERE is_active AND definition_json @> '{"use_in_project": true}'::jsonb;

CREATE TABLE IF NOT EXISTS admin.project_section_templates (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  template_key VARCHAR(100) NOT NULL,
  name VARCHAR(255) NOT NULL,
  version INTEGER NOT NULL CHECK (version > 0),
  definition_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT FALSE,
  published_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_admin_project_section_templates_key_version
    UNIQUE (template_key, version)
);

CREATE INDEX IF NOT EXISTS idx_admin_project_section_templates_active
  ON admin.project_section_templates (is_active);

DROP INDEX IF EXISTS admin.uq_admin_project_section_templates_active_key;

-- Deve existir somente uma versão ativa em toda a plataforma, sem relação com template_key.
WITH active_templates AS (
  SELECT id,
         ROW_NUMBER() OVER (
           ORDER BY published_at DESC NULLS LAST, id DESC
         ) AS position
  FROM admin.project_section_templates
  WHERE is_active
)
UPDATE admin.project_section_templates AS template
SET is_active = FALSE,
    updated_at = NOW()
FROM active_templates
WHERE template.id = active_templates.id
  AND active_templates.position > 1;

CREATE UNIQUE INDEX IF NOT EXISTS uq_admin_project_section_templates_single_active
  ON admin.project_section_templates ((is_active)) WHERE is_active;

-- Seed: primeiro template

INSERT INTO admin.project_section_templates
  (template_key, name, version, definition_json, is_active, published_at)
SELECT
  'project_doc_sections', 'Secoes do projeto escrito', 1,
  $seed${
  "schema_version": 1,
  "sections": [
    {
      "key": "background",
      "label": "Contexto",
      "guidance": [
        "Contexto clínico/científico e por que este estudo é relevante."
      ],
      "prompt": "",
      "required": true
    },
    {
      "key": "research_questions",
      "label": "Perguntas de Pesquisa / Hipóteses",
      "guidance": [
        "Perguntas ou hipóteses específicas e testáveis."
      ],
      "prompt": "",
      "required": true
    },
    {
      "key": "objectives",
      "label": "Objetivos",
      "guidance": [
        "Objetivos primários e secundários alinhados às perguntas."
      ],
      "prompt": "",
      "required": true
    },
    {
      "key": "data_sources",
      "label": "Fontes de Dados",
      "guidance": [
        "Conjuntos de dados, tabelas, vínculos, periodicidade de atualização, acesso e governança."
      ],
      "prompt": "",
      "required": true
    },
    {
      "key": "study_population",
      "label": "População do Estudo",
      "guidance": [
        "Critérios de inclusão/exclusão, definição da coorte e datas de índice."
      ],
      "prompt": "",
      "required": true
    },
    {
      "key": "variables_endpoints",
      "label": "Variáveis e Desfechos",
      "guidance": [
        "Preditoras, desfechos, covariáveis, campos derivados e definições de endpoints. Seja explícito sobre tipos, codificação e expectativas para dados ausentes."
      ],
      "prompt": "",
      "required": true
    },
    {
      "key": "methods_analysis",
      "label": "Métodos, Plano e Fluxo de Análise",
      "guidance": [
        "Métodos estatísticos/ML, famílias de modelos, estratégia de validação, análises de sensibilidade, reprodutibilidade e como a análise será executada na prática (entradas, etapas, parâmetros e saídas)."
      ],
      "prompt": "",
      "required": true
    },
    {
      "key": "responsible_ai",
      "label": "IA Responsável: Viés, Justiça e Explicabilidade",
      "guidance": [
        "Riscos de viés nos dados e no modelo, estratégias de equidade e justiça (subgrupos, métricas justas), exigências de explicabilidade e interpretabilidade, e planos de mitigação."
      ],
      "prompt": "",
      "required": true
    },
    {
      "key": "expected_artifacts",
      "label": "Artefatos e Entregáveis Esperados",
      "guidance": [
        "Entregáveis concretos que a análise deve produzir: tabelas resumo, gráficos, modelos ajustados, saídas de pontuação, formatos de exportação (CSV, PDF) e relatórios. Nomeie cada artefato e qual decisão ele apoia."
      ],
      "prompt": "",
      "required": true
    },
    {
      "key": "risks_limitations",
      "label": "Riscos e Limitações",
      "guidance": [
        "Riscos científicos, de qualidade de dados e operacionais."
      ],
      "prompt": "",
      "required": true
    },
    {
      "key": "references",
      "label": "Referências",
      "guidance": [
        "Trabalhos anteriores, protocolos e literatura relevante."
      ],
      "prompt": "",
      "required": true
    }
  ]
}$seed$::jsonb,
  TRUE, NOW()
WHERE NOT EXISTS (
  SELECT 1 FROM admin.project_section_templates
  WHERE template_key = 'project_doc_sections'
);

CREATE TABLE IF NOT EXISTS admin.project_versions (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  project_id INTEGER NOT NULL
    REFERENCES admin.projects(id) ON DELETE CASCADE,
  version_number INTEGER NOT NULL,
  source_wizard_session_id INTEGER NOT NULL
    REFERENCES assistant.wizard_sessions(id) ON DELETE RESTRICT,
  questionnaire_id INTEGER NULL
    REFERENCES admin.questionnaires(id) ON DELETE RESTRICT,
  user_coep_data_id INTEGER NULL,
  characterization_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  status shared.project_status NOT NULL,
  submitted_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_admin_project_versions_project_number
    UNIQUE (project_id, version_number)
);

ALTER TABLE admin.project_versions
  ADD COLUMN IF NOT EXISTS user_coep_data_id INTEGER;

ALTER TABLE admin.project_versions
  ADD COLUMN IF NOT EXISTS questionnaire_id INTEGER;

ALTER TABLE admin.project_versions
  ALTER COLUMN user_coep_data_id DROP NOT NULL;

ALTER TABLE admin.project_versions
  DROP CONSTRAINT IF EXISTS uq_admin_project_versions_source_session;

CREATE INDEX IF NOT EXISTS idx_admin_project_versions_project_id
  ON admin.project_versions (project_id);
CREATE INDEX IF NOT EXISTS idx_admin_project_versions_source_wizard_session_id
  ON admin.project_versions (source_wizard_session_id);
CREATE INDEX IF NOT EXISTS idx_admin_project_versions_user_coep_data_id
  ON admin.project_versions (user_coep_data_id);
CREATE INDEX IF NOT EXISTS idx_admin_project_versions_questionnaire_id
  ON admin.project_versions (questionnaire_id);
CREATE INDEX IF NOT EXISTS idx_admin_projects_owner_user_id
  ON admin.projects (owner_user_id);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'fk_admin_project_versions_questionnaire'
  ) THEN
    ALTER TABLE admin.project_versions
      ADD CONSTRAINT fk_admin_project_versions_questionnaire
      FOREIGN KEY (questionnaire_id)
      REFERENCES admin.questionnaires(id)
      ON DELETE RESTRICT;
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS admin.evaluations (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  project_version_id INTEGER NOT NULL
    REFERENCES admin.project_versions(id) ON DELETE CASCADE,
  assigned_to_user_id INTEGER NULL
    REFERENCES shared.users(id) ON DELETE SET NULL,
  assigned_by_user_id INTEGER NULL
    REFERENCES shared.users(id) ON DELETE SET NULL,
  evaluated_by_user_id INTEGER NULL
    REFERENCES shared.users(id) ON DELETE SET NULL,
  status admin.evaluation_status NOT NULL,
  justification TEXT NULL,
  certification_decision admin.certification_decision NULL,
  certification_reason TEXT NULL,
  evaluated_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE assistant.wizard_sessions
  ADD COLUMN IF NOT EXISTS project_section_template_id INTEGER;
ALTER TABLE admin.project_versions
  ADD COLUMN IF NOT EXISTS project_section_template_id INTEGER;

CREATE INDEX IF NOT EXISTS idx_assistant_wizard_sessions_section_template_id
  ON assistant.wizard_sessions (project_section_template_id);
CREATE INDEX IF NOT EXISTS idx_admin_project_versions_section_template_id
  ON admin.project_versions (project_section_template_id);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint
                 WHERE conname = 'fk_assistant_wizard_sessions_section_template') THEN
    ALTER TABLE assistant.wizard_sessions
      ADD CONSTRAINT fk_assistant_wizard_sessions_section_template
      FOREIGN KEY (project_section_template_id)
      REFERENCES admin.project_section_templates(id) ON DELETE RESTRICT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint
                 WHERE conname = 'fk_admin_project_versions_section_template') THEN
    ALTER TABLE admin.project_versions
      ADD CONSTRAINT fk_admin_project_versions_section_template
      FOREIGN KEY (project_section_template_id)
      REFERENCES admin.project_section_templates(id) ON DELETE RESTRICT;
  END IF;
END $$;

-- Backfill: sessões de escrita existentes passam a apontar para o modelo inicial.
UPDATE assistant.wizard_sessions s
SET project_section_template_id = t.id
FROM admin.project_section_templates t
WHERE t.template_key = 'project_doc_sections'
  AND t.version = 1
  AND s.wizard_type = 'project_doc'
  AND s.project_section_template_id IS NULL;

-- Versões submetidas herdam o modelo da sessão de origem.
UPDATE admin.project_versions v
SET project_section_template_id = s.project_section_template_id
FROM assistant.wizard_sessions s
WHERE v.source_wizard_session_id = s.id
  AND s.project_section_template_id IS NOT NULL
  AND v.project_section_template_id IS NULL;

ALTER TABLE admin.evaluations
  ADD COLUMN IF NOT EXISTS assigned_to_user_id INTEGER NULL
    REFERENCES shared.users(id) ON DELETE SET NULL;
ALTER TABLE admin.evaluations
  ADD COLUMN IF NOT EXISTS assigned_by_user_id INTEGER NULL
    REFERENCES shared.users(id) ON DELETE SET NULL;
ALTER TABLE admin.evaluations
  ADD COLUMN IF NOT EXISTS certification_decision admin.certification_decision NULL;
ALTER TABLE admin.evaluations
  ADD COLUMN IF NOT EXISTS certification_reason TEXT NULL;

CREATE INDEX IF NOT EXISTS idx_admin_evaluations_project_version_id
  ON admin.evaluations (project_version_id);
CREATE INDEX IF NOT EXISTS idx_admin_evaluations_assigned_to_user_id
  ON admin.evaluations (assigned_to_user_id);
CREATE INDEX IF NOT EXISTS idx_admin_evaluations_status
  ON admin.evaluations (status);

CREATE TABLE IF NOT EXISTS admin.project_documents (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  project_version_id INTEGER NOT NULL REFERENCES admin.project_versions(id) ON DELETE CASCADE,
  source_export_artifact_id INTEGER NULL REFERENCES assistant.export_artifacts(id) ON DELETE SET NULL,
  document_type VARCHAR(100) NOT NULL,
  original_filename VARCHAR(255) NOT NULL,
  storage_path TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE admin.project_documents
  ADD COLUMN IF NOT EXISTS project_version_id INTEGER;

CREATE INDEX IF NOT EXISTS idx_admin_project_documents_project_version_id
  ON admin.project_documents (project_version_id);
CREATE INDEX IF NOT EXISTS idx_admin_project_documents_source_export_artifact_id
  ON admin.project_documents (source_export_artifact_id);

CREATE TABLE IF NOT EXISTS shared.project_status_history (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  project_version_id INTEGER NOT NULL REFERENCES admin.project_versions(id) ON DELETE CASCADE,
  status shared.project_status NOT NULL,
  notes TEXT NULL,
  actor_user_id INTEGER NULL REFERENCES shared.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE shared.project_status_history
  ADD COLUMN IF NOT EXISTS project_version_id INTEGER;

CREATE INDEX IF NOT EXISTS idx_shared_project_status_history_actor_user_id
  ON shared.project_status_history (actor_user_id);
CREATE INDEX IF NOT EXISTS idx_shared_project_status_history_project_version_id
  ON shared.project_status_history (project_version_id);

DO $$
BEGIN
IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'shared'
    AND table_name = 'project_status_history'
    AND column_name = 'status'
    AND data_type <> 'USER-DEFINED'
) THEN
    ALTER TABLE shared.project_status_history
    ALTER COLUMN status TYPE shared.project_status
    USING status::shared.project_status;
END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'admin'
      AND table_name = 'projects'
      AND column_name = 'source_wizard_session_id'
  ) THEN
    INSERT INTO admin.project_versions (
      project_id, version_number, source_wizard_session_id,
      characterization_snapshot, status, submitted_at
    )
    SELECT
      p.id, 1, p.source_wizard_session_id,
      '{}'::jsonb,
      COALESCE(
        (SELECT status FROM shared.project_status_history
         WHERE project_id = p.id ORDER BY created_at DESC LIMIT 1),
        'submitted_to_committee'::shared.project_status
      ),
      p.submitted_at
    FROM admin.projects p
    WHERE p.source_wizard_session_id IS NOT NULL
      AND NOT EXISTS (SELECT 1 FROM admin.project_versions v WHERE v.project_id = p.id);
  END IF;

  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'admin'
      AND table_name = 'project_documents'
      AND column_name = 'project_id'
  ) THEN
    UPDATE admin.project_documents d
    SET project_version_id = v.id
    FROM admin.project_versions v
    WHERE v.project_id = d.project_id
      AND v.version_number = 1
      AND d.project_version_id IS NULL;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'shared'
      AND table_name = 'project_status_history'
      AND column_name = 'project_id'
  ) THEN
    UPDATE shared.project_status_history h
    SET project_version_id = v.id
    FROM admin.project_versions v
    WHERE v.project_id = h.project_id
      AND v.version_number = 1
      AND h.project_version_id IS NULL;
  END IF;
END $$;

ALTER TABLE admin.project_documents
  ALTER COLUMN project_version_id SET NOT NULL;
ALTER TABLE shared.project_status_history
  ALTER COLUMN project_version_id SET NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conrelid = 'admin.project_documents'::regclass
      AND confrelid = 'admin.project_versions'::regclass
      AND contype = 'f'
  ) THEN
    ALTER TABLE admin.project_documents
      ADD CONSTRAINT fk_admin_project_documents_project_version
      FOREIGN KEY (project_version_id)
      REFERENCES admin.project_versions(id)
      ON DELETE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conrelid = 'shared.project_status_history'::regclass
      AND confrelid = 'admin.project_versions'::regclass
      AND contype = 'f'
  ) THEN
    ALTER TABLE shared.project_status_history
      ADD CONSTRAINT fk_shared_project_status_history_project_version
      FOREIGN KEY (project_version_id)
      REFERENCES admin.project_versions(id)
      ON DELETE CASCADE;
  END IF;
END $$;

ALTER TABLE admin.projects
  DROP CONSTRAINT IF EXISTS projects_source_wizard_session_id_key;
ALTER TABLE admin.projects
  DROP COLUMN IF EXISTS source_wizard_session_id;

CREATE TABLE IF NOT EXISTS admin.specialties (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  code VARCHAR(100) NOT NULL UNIQUE,
  name VARCHAR(255) NOT NULL,
  name_normalized VARCHAR(255) NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  guidance_context TEXT NOT NULL DEFAULT '',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_admin_specialties_is_active
  ON admin.specialties (is_active);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'uq_admin_specialties_name'
      AND conrelid = 'admin.specialties'::regclass
  ) THEN
    ALTER TABLE admin.specialties
      ADD CONSTRAINT uq_admin_specialties_name UNIQUE (name);
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS admin.researcher_profiles (
  user_id INTEGER PRIMARY KEY REFERENCES shared.users(id) ON DELETE CASCADE,
  research_area VARCHAR(255),
  position VARCHAR(255),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS admin.committee_member_profiles (
  user_id INTEGER PRIMARY KEY REFERENCES shared.users(id) ON DELETE CASCADE,
  specialty_id INTEGER NOT NULL REFERENCES admin.specialties(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS admin.user_coep_data (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES shared.users(id) ON DELETE CASCADE,
  caae VARCHAR(50) NOT NULL,
  opinion_number VARCHAR(50) NOT NULL,
  approval_date DATE NOT NULL,
  document_filename VARCHAR(255) NOT NULL,
  document_storage_path TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_admin_user_coep_data_user_caae UNIQUE (user_id, caae)
);

ALTER TABLE shared.user_auth_evaluations
  ADD COLUMN IF NOT EXISTS user_coep_data_id INTEGER;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'fk_shared_user_auth_evaluations_coep'
  ) THEN
    ALTER TABLE shared.user_auth_evaluations
      ADD CONSTRAINT fk_shared_user_auth_evaluations_coep
      FOREIGN KEY (user_coep_data_id)
      REFERENCES admin.user_coep_data(id)
      ON DELETE SET NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'fk_admin_project_versions_user_coep'
  ) THEN
    ALTER TABLE admin.project_versions
      ADD CONSTRAINT fk_admin_project_versions_user_coep
      FOREIGN KEY (user_coep_data_id)
      REFERENCES admin.user_coep_data(id)
      ON DELETE RESTRICT;
  END IF;
END $$;

ALTER TABLE shared.project_status_history
  ADD COLUMN IF NOT EXISTS evaluation_id INTEGER;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'fk_shared_status_history_evaluation'
  ) THEN
    ALTER TABLE shared.project_status_history
      ADD CONSTRAINT fk_shared_status_history_evaluation
      FOREIGN KEY (evaluation_id)
      REFERENCES admin.evaluations(id)
      ON DELETE SET NULL;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_shared_status_history_evaluation_id
  ON shared.project_status_history (evaluation_id);

ALTER TABLE admin.project_documents
  DROP COLUMN IF EXISTS project_id;
ALTER TABLE admin.project_documents
  DROP COLUMN IF EXISTS is_current;
ALTER TABLE shared.project_status_history
  DROP COLUMN IF EXISTS project_id;

-- Migration: remove a estrutura legada de avaliações do comitê.
-- A relação canônica será criada acima; não há backfill de dados de teste.
ALTER TABLE shared.project_status_history
  DROP CONSTRAINT IF EXISTS fk_shared_status_history_committee_evaluation;
ALTER TABLE shared.project_status_history
  DROP COLUMN IF EXISTS committee_evaluation_id;
DROP TABLE IF EXISTS admin.committee_evaluations;
-- Instalações antigas podem ainda ter tabelas no schema assistant dependentes
-- deste tipo. Mantemos o tipo órfão para reaplicar o SQL sem apagar histórico.

-- Delivery 0 is the written submission; report deliveries start at 1.
-- Evaluation rounds append decisions without replacing previous opinions.
ALTER TABLE admin.evaluations
  ADD COLUMN IF NOT EXISTS round_number INTEGER,
  ADD COLUMN IF NOT EXISTS delivery_number INTEGER NOT NULL DEFAULT 0 CHECK (delivery_number >= 0),
  ADD COLUMN IF NOT EXISTS committee_member_user_id INTEGER REFERENCES shared.users(id) ON DELETE SET NULL;

WITH numbered AS (
  SELECT id, ROW_NUMBER() OVER (PARTITION BY project_version_id ORDER BY id) AS number
  FROM admin.evaluations
)
UPDATE admin.evaluations e SET round_number = n.number
FROM numbered n WHERE e.id = n.id AND e.round_number IS NULL;
ALTER TABLE admin.evaluations ALTER COLUMN round_number SET DEFAULT 1;
ALTER TABLE admin.evaluations ALTER COLUMN round_number SET NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_admin_evaluations_version_round
  ON admin.evaluations(project_version_id, round_number);

-- Recover the committee member retained by the legacy handoff when possible.
UPDATE admin.evaluations e SET committee_member_user_id = COALESCE(
  (SELECT id FROM shared.users WHERE id = e.assigned_to_user_id AND role::text = 'committee'),
  (SELECT id FROM shared.users WHERE id = e.evaluated_by_user_id AND role::text = 'committee'),
  (SELECT id FROM shared.users WHERE id = e.assigned_by_user_id AND role::text = 'committee')
) WHERE e.committee_member_user_id IS NULL;

ALTER TABLE admin.project_versions
  ADD COLUMN IF NOT EXISTS revision_evaluation_id INTEGER REFERENCES admin.evaluations(id) ON DELETE RESTRICT;
CREATE UNIQUE INDEX IF NOT EXISTS project_versions_revision_evaluation_id_key
  ON admin.project_versions(revision_evaluation_id);

ALTER TABLE admin.project_documents
  ADD COLUMN IF NOT EXISTS delivery_number INTEGER NOT NULL DEFAULT 0 CHECK (delivery_number >= 0),
  ADD COLUMN IF NOT EXISTS questionnaire_id INTEGER REFERENCES admin.questionnaires(id) ON DELETE RESTRICT;
CREATE INDEX IF NOT EXISTS idx_admin_project_documents_delivery
  ON admin.project_documents(project_version_id, delivery_number);

ALTER TABLE assistant.export_artifacts
  ADD COLUMN IF NOT EXISTS questionnaire_id INTEGER REFERENCES admin.questionnaires(id) ON DELETE RESTRICT;

-- Avaliações pós-sala segura anteriores à numeração pertencem à entrega de relatório.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'admin' AND table_name = 'evaluations' AND column_name = 'evaluation_context'
  ) THEN
    UPDATE admin.evaluations
    SET delivery_number = 1
    WHERE evaluation_context::text = 'post_safe_room' AND delivery_number = 0;

    UPDATE admin.project_documents d
    SET delivery_number = 1
    WHERE d.delivery_number = 0
      AND d.document_type IN ('report', 'report_artifact', 'filled_questionnaire')
      AND EXISTS (
        SELECT 1 FROM admin.evaluations e
        WHERE e.project_version_id = d.project_version_id AND e.evaluation_context::text = 'post_safe_room'
      );

    UPDATE admin.project_versions v
    SET status = 'report_under_review'
    WHERE v.status::text = 'under_review' AND EXISTS (
      SELECT 1 FROM admin.evaluations e
      WHERE e.project_version_id = v.id AND e.evaluation_context::text = 'post_safe_room'
        AND e.status::text = 'to_review' AND NOT EXISTS (
          SELECT 1 FROM admin.evaluations newer
          WHERE newer.project_version_id = v.id AND newer.round_number > e.round_number
        )
    );

    UPDATE admin.project_versions v
    SET status = 'safe_room_reuse_requested'
    WHERE v.status::text IN ('needs_changes', 'under_review') AND EXISTS (
      SELECT 1 FROM admin.evaluations e
      WHERE e.project_version_id = v.id AND e.evaluation_context::text = 'post_safe_room'
        AND e.status::text IN ('needs_changes', 'needs_changes_by_committee') AND NOT EXISTS (
          SELECT 1 FROM admin.evaluations newer
          WHERE newer.project_version_id = v.id AND newer.round_number > e.round_number
        )
    );
  END IF;
END $$;

COMMIT;
