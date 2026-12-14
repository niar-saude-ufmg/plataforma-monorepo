import asyncio
import copy
import json
from datetime import datetime, timezone
from io import BytesIO
from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock, patch

from docx import Document
from fastapi import Request

from app.api import projects
from app.models import ExportArtifact, ProjectDocument, ProjectVersion, Questionnaire
from app.services.docgen.questionnaire import build_questionnaire_doc
from app.services.submission import materializer


def form():
    definition = {"key": "entrada", "title": "Formulário de entrada", "version": 2,
        "information": {"title": "Orientações", "content": "Confira as respostas.", "severity": "info"},
        "sections": [{"id": "projeto", "index": "Parte A", "title": "Projeto", "questions": [
            {"id": "tarefas", "index": "A3", "title": "Tarefas de IA", "label": "Identifique as tarefas.", "type": "table", "columns": [
                {"id": "codigo", "label": "Código", "type": "text"}, {"id": "nome", "label": "Nome", "type": "text"}
            ], "reference": {"id_column": "codigo", "value_column": "nome"}}
        ]}, {"id": "detalhe", "index": "Parte B", "title": "Detalhes", "reference": {"table_id": "tarefas"}, "questions": [
            {"id": "grupo", "index": "B2", "title": "Entradas e saídas", "type": "group", "fields": [
                {"id": "entrada", "type": "textarea", "label": "Entradas"},
                {"id": "tipo", "type": "radio", "label": "Tipo", "options": [{"id": "propria", "value": "Base própria"}, {"id": "niar", "value": "Base NIAR"}]}
            ]}
        ]}]}
    draft = {"questionnaire_id": 12, "sections": {"projeto": {"tarefas": [
        {"id": "r1", "values": {"codigo": "T01", "nome": "Geração de dados"}, "selected": True}
    ]}, "detalhe": [{"id": "r1", "description": "Geração de dados", "answers": {"grupo": {"entrada": "Dados clínicos", "tipo": "propria"}}}]}}
    return definition, draft


def wizard(draft):
    return SimpleNamespace(id=42, user_id=7, title="Pesquisa", section_data=json.dumps({"background": "Contexto", "_questionnaire": draft}),
        project_section_template_id=None, llm_model_used="", updated_at=None)


def test_filled_docx_uses_configured_structure_labels_tables_and_answers():
    definition, draft = form()
    doc = build_questionnaire_doc(definition=definition, draft=draft, project_title="Pesquisa", user_email="pesquisador@example.org")
    buffer = BytesIO()
    doc.save(buffer)
    reopened = Document(BytesIO(buffer.getvalue()))
    text = "\n".join(paragraph.text for paragraph in reopened.paragraphs)
    for expected in ["Formulário de entrada", "Parte A · Projeto", "A3 · Tarefas de IA", "Parte B · Detalhes", "B2 · Entradas e saídas", "Geração de dados", "Dados clínicos", "Base própria", "Orientações: Confira as respostas."]:
        assert expected in text
    assert [cell.text for cell in reopened.tables[0].rows[0].cells] == ["Código", "Nome", "Aplicar"]
    assert [cell.text for cell in reopened.tables[0].rows[1].cells] == ["T01", "Geração de dados", "Sim"]


def test_materialization_records_form_version_and_independent_snapshot():
    _, draft = form()
    session = wizard(draft)
    db = MagicMock()
    db.execute = AsyncMock()
    async def flush():
        for call in db.add.call_args_list:
            if getattr(call.args[0], "id", None) is None:
                call.args[0].id = 101
    db.flush = AsyncMock(side_effect=flush)
    original = copy.deepcopy(draft)
    artifacts = [ExportArtifact(session_id=42, filename=name, file_path=name, artifact_type=kind, questionnaire_id=12 if kind == "filled_questionnaire" else None) for name, kind in [
        ("projeto.docx", "project_docx"), ("data_clean.py", "data_clean_script"), ("formulario.docx", "filled_questionnaire")
    ]]
    with patch.object(materializer, "assert_submission_allowed", new=AsyncMock(return_value=(None, None, None))):
        asyncio.run(materializer.materialize_project(db_session=db, session=session, user_id=7, docx_artifact=artifacts[0], additional_artifacts=artifacts[1:]))
    added = [call.args[0] for call in db.add.call_args_list]
    version = next(item for item in added if isinstance(item, ProjectVersion))
    assert version.questionnaire_id == 12
    assert version.characterization_snapshot["questionnaire"] == original
    documents = [item for item in added if isinstance(item, ProjectDocument)]
    assert {item.document_type for item in documents} == {"project_docx", "data_clean_script", "filled_questionnaire"}
    assert next(item for item in documents if item.document_type == "filled_questionnaire").questionnaire_id == 12
    session.section_data = json.dumps({"_questionnaire": {"questionnaire_id": 12, "sections": {}}})
    assert version.characterization_snapshot["questionnaire"] == original


def test_submission_writes_three_individual_files_and_no_zip(tmp_path):
    definition, draft = form()
    session = wizard(draft)
    record = Questionnaire(id=12, questionnaire_key="entrada", version=2, title="Entrada", definition_json=definition, is_active=False, published_at=datetime.now(timezone.utc))
    db = MagicMock()
    db.get = AsyncMock(return_value=record)
    db.commit = AsyncMock()
    cleaning = SimpleNamespace(id=84, script_content="print('ok')", llm_model_used="", current_step="validation", updated_at=None)
    request = MagicMock(spec=Request)
    request.client = None
    with patch.object(projects, "_get_project_doc_session", new=AsyncMock(return_value=session)), patch.object(projects, "assert_submission_allowed", new=AsyncMock(return_value=(None, None, None))), patch.object(projects, "_get_linked_cleaning_session", new=AsyncMock(return_value=cleaning)), patch.object(projects, "get_exports_dir", return_value=str(tmp_path)), patch.object(projects, "materialize_project", new_callable=AsyncMock, return_value=SimpleNamespace(id=9)) as persist, patch.object(projects, "log_audit", new_callable=AsyncMock):
        response = asyncio.run(projects.submit_for_review(42, request, SimpleNamespace(id=7, email="pesquisador@example.org"), db))
    assert response.submitted is True
    assert response.project_id == 9
    assert response.version_number == 1
    files = list(tmp_path.iterdir())
    assert len(files) == 3
    assert not list(tmp_path.glob("*.zip"))
    assert next(tmp_path.glob("*.py")).read_text() == "print('ok')"
    artifacts = db.add_all.call_args.args[0]
    assert {item.artifact_type for item in artifacts} == {"project_docx", "data_clean_script", "filled_questionnaire"}
    filled = next(item for item in artifacts if item.artifact_type == "filled_questionnaire")
    assert filled.questionnaire_id == 12
    assert len(Document(filled.file_path).tables) == 1
    assert persist.call_args.kwargs["additional_artifacts"] == artifacts[1:]
    db.commit.assert_awaited_once()
