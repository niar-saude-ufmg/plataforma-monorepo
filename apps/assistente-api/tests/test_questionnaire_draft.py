import copy
import json
from datetime import datetime, timezone
from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock, patch

import pytest
from fastapi import HTTPException, Request
from pydantic import ValidationError

from app.api import projects
from app.models import Questionnaire, WizardSession, WizardType
from app.schemas import WizardSessionUpdate
from app.schemas.questionnaire import QuestionnaireAnswerError, validate_questionnaire_draft
from app.services.wizards.questionnaire_draft import merge_project_section_data
from app.services.wizards.orchestrator import run_quality_check


@pytest.fixture
def definition():
    return {"key": "entrada", "version": 2, "title": "Entrada", "sections": [
        {"id": "projeto", "title": "Projeto", "questions": [
            {"id": "nome", "type": "text", "label": "Nome", "required": True},
            {"id": "tarefas", "type": "table", "label": "Tarefas", "columns": [
                {"id": "codigo", "label": "Código", "type": "text"},
                {"id": "nome", "label": "Nome", "type": "textarea"},
            ], "reference": {"id_column": "codigo", "value_column": "nome"}},
        ]},
        {"id": "detalhes", "title": "Detalhes", "reference": {"table_id": "tarefas"}, "questions": [
            {"id": "objetivo", "type": "textarea", "label": "Objetivo", "required": True},
            {"id": "grupo", "type": "group", "fields": [
                {"id": "entrada", "type": "textarea", "label": "Entrada"},
                {"id": "tipos", "type": "checkbox", "label": "Tipos", "options": [{"id": "a", "value": "A"}, {"id": "b", "value": "B"}]},
                {"id": "origem", "type": "radio", "label": "Origem", "options": [{"id": "a", "value": "A"}, {"id": "b", "value": "B"}]},
                {"id": "fontes", "type": "table", "label": "Fontes", "columns": [{"id": "fonte", "label": "Fonte", "type": "text"}]},
            ]},
        ]},
    ]}


@pytest.fixture
def draft():
    return {"questionnaire_id": 12, "sections": {
        "projeto": {"nome": "Pesquisa", "tarefas": [
            {"id": "row-1", "values": {"codigo": "T-01", "nome": "Geração"}, "selected": True},
            {"id": "row-2", "values": {"codigo": "T-02", "nome": "Predição"}, "selected": False},
        ]},
        "detalhes": [{"id": "row-1", "description": "Geração", "answers": {
            "objetivo": "Gerar dados", "grupo": {"entrada": "Dados", "tipos": ["a"], "origem": "b", "fontes": [{"id": "r", "values": {"fonte": "Base própria"}}]}
        }}],
    }}


def database(definition):
    db = MagicMock()
    db.get = AsyncMock(return_value=Questionnaire(id=12, questionnaire_key="entrada", version=2,
        title="Entrada", definition_json=definition, published_at=datetime.now(timezone.utc), is_active=True))
    db.commit = AsyncMock()
    return db


def wizard(section_data):
    now = datetime.now(timezone.utc)
    return WizardSession(id=42, user_id=7, wizard_type=WizardType.project_doc, title="Projeto", current_step="questionnaire",
        section_data=json.dumps({"_wizard_flow_version": 2, **section_data}), dataset_id=None, linked_project_id=None,
        script_content="", validation_result="{}", quality_checklist="{}", llm_model_used="", created_at=now, updated_at=now,
        messages=[], section_template=None)


def test_validates_partial_questions_groups_tables_and_selected_occurrences(definition, draft):
    assert validate_questionnaire_draft(definition, draft) == draft
    empty = {"questionnaire_id": 12, "sections": {}}
    assert validate_questionnaire_draft(definition, empty) == empty
    assert validate_questionnaire_draft(definition, {**empty, "sections": {"projeto": {"nome": ""}}})["sections"]["projeto"]["nome"] == ""


@pytest.mark.parametrize("invalid", [None, {}, {"questionnaire_id": True, "sections": {}}, {"questionnaire_id": "12", "sections": {}},
    {"questionnaire_id": 12, "sections": {}, "extra": True}])
def test_rejects_invalid_envelope(definition, invalid):
    with pytest.raises(ValidationError):
        validate_questionnaire_draft(definition, invalid)


@pytest.mark.parametrize("answer", [[], None, 123, {"desconhecida": "valor"}, {"nome": ["valor"]},
    {"tarefas": [{"id": "r", "values": {"extra": "valor"}}]},
    {"tarefas": [{"id": "r", "values": {"codigo": "T1", "nome": "Nome"}, "selected": "true"}]},
    {"tarefas": [{"id": "r", "values": {"nome": "Nome"}, "selected": True}]},
    {"tarefas": [{"id": "r", "values": {}}, {"id": "r", "values": {}}]},
    {"tarefas": [{"id": "a", "values": {"codigo": "T1"}}, {"id": "b", "values": {"codigo": "T1"}}]},
])
def test_rejects_invalid_answers_and_table_rows(definition, answer):
    with pytest.raises((QuestionnaireAnswerError, ValidationError)):
        validate_questionnaire_draft(definition, {"questionnaire_id": 12, "sections": {"projeto": answer}})


@pytest.mark.parametrize("occurrence", [
    {"id": "row-2", "description": "Predição", "answers": {}},
    {"id": "missing", "description": "Outra", "answers": {}},
    {"id": "row-1", "description": "Descrição incorreta", "answers": {}},
    {"id": "row-1", "description": "Geração", "answers": {"grupo": {"tipos": ["a", "a"]}}},
    {"id": "row-1", "description": "Geração", "answers": {"grupo": {"origem": "x"}}},
    {"id": "row-1", "description": "Geração", "answers": {"grupo": {"fontes": [{"id": "r", "values": {}, "selected": True}]}}},
])
def test_rejects_invalid_reference_or_group_answers(definition, draft, occurrence):
    draft["sections"]["detalhes"] = [occurrence]
    with pytest.raises(QuestionnaireAnswerError):
        validate_questionnaire_draft(definition, draft)


def test_rejects_duplicate_occurrences_and_missing_source(definition, draft):
    draft["sections"]["detalhes"] *= 2
    with pytest.raises(QuestionnaireAnswerError):
        validate_questionnaire_draft(definition, draft)
    draft["sections"].pop("projeto")
    draft["sections"]["detalhes"] = draft["sections"]["detalhes"][:1]
    with pytest.raises(QuestionnaireAnswerError):
        validate_questionnaire_draft(definition, draft)


@pytest.mark.asyncio
async def test_text_updates_preserve_questionnaire_without_rebinding(definition, draft):
    db = database(definition)
    previous = {"background": "Original", "objectives": "Preservar", "_questionnaire": draft}
    original = copy.deepcopy(previous)
    merged = await merge_project_section_data(db, previous, {"background": "Revisão"})
    assert merged == {**previous, "background": "Revisão"}
    assert previous == original
    db.get.assert_not_awaited()


@pytest.mark.asyncio
async def test_questionnaire_updates_preserve_texts_and_use_explicit_full_snapshot(definition, draft):
    db = database(definition)
    previous = {"background": "Preservar", "_questionnaire": draft}
    updated = {"questionnaire_id": 12, "sections": {}}
    merged = await merge_project_section_data(db, previous, {"_questionnaire": updated})
    assert merged == {"background": "Preservar", "_questionnaire": updated}
    db.get.assert_awaited_once_with(Questionnaire, 12)


@pytest.mark.asyncio
async def test_keeps_published_version_after_deactivation(definition, draft):
    db = database(definition)
    db.get.return_value.is_active = False
    assert (await merge_project_section_data(db, {"_questionnaire": draft}, {"_questionnaire": draft}))["_questionnaire"] == draft
    with pytest.raises(HTTPException) as error:
        await merge_project_section_data(db, {}, {"_questionnaire": draft})
    assert error.value.status_code == 409


@pytest.mark.asyncio
async def test_rejects_missing_unpublished_changed_or_deleted_questionnaire(definition, draft):
    db = database(definition)
    for previous, incoming, expected in [
        ({"_questionnaire": draft}, {**draft, "questionnaire_id": 13}, 409),
        ({"_questionnaire": draft}, None, 422),
    ]:
        with pytest.raises(HTTPException) as error:
            await merge_project_section_data(db, previous, {"_questionnaire": incoming})
        assert error.value.status_code == expected
    db.get.assert_not_awaited()
    db.get.return_value.published_at = None
    with pytest.raises(HTTPException) as error:
        await merge_project_section_data(db, {}, {"_questionnaire": draft})
    assert error.value.status_code == 409
    db.get.return_value = None
    with pytest.raises(HTTPException) as error:
        await merge_project_section_data(db, {}, {"_questionnaire": draft})
    assert error.value.status_code == 404


@pytest.mark.asyncio
@pytest.mark.parametrize("route", ["patch", "save-draft"])
async def test_save_and_reopen_via_existing_routes(definition, draft, route):
    db = database(definition)
    session = wizard({"background": "Contexto"})
    result = MagicMock()
    result.scalar_one_or_none.return_value = session
    result.scalar_one.return_value = session
    result.scalars.return_value.all.return_value = [session]
    db.execute = AsyncMock(return_value=result)
    user = SimpleNamespace(id=7)
    request = MagicMock(spec=Request)
    request.client = None
    async def output(database_session, stored, **kwargs):
        return projects._session_out(stored)
    async def save(data):
        body = WizardSessionUpdate(section_data=data)
        if route == "patch":
            return await projects.update_project(42, body, user, db)
        return await projects.save_draft(42, body, request, user, db)
    with patch.object(projects, "_session_with_submission", side_effect=output), patch.object(projects, "log_audit", new_callable=AsyncMock), patch.object(projects, "_linked_cleaning_steps", new=AsyncMock(return_value={})):
        saved = await save({"_questionnaire": draft})
        assert saved.section_data["background"] == "Contexto"
        assert saved.section_data["_questionnaire"] == draft
        assert db.execute.call_args_list[0].args[0]._for_update_arg is not None
        await save({"background": "Contexto revisado"})
        detail = await projects.get_project(42, user, db)
        listed = await projects.list_projects(user, db)
        assert detail.section_data["_questionnaire"] == draft
        assert listed[0].section_data["_questionnaire"] == draft
        assert detail.section_data["background"] == "Contexto revisado"
        assert db.execute.call_args_list[0].args[0].compile().params["user_id_1"] == user.id


@pytest.mark.asyncio
@pytest.mark.parametrize("route", ["patch", "save-draft"])
async def test_invalid_form_does_not_commit_title_or_answers(definition, draft, route):
    db = database(definition)
    session = wizard({"background": "Preservar"})
    original = session.section_data
    result = MagicMock()
    result.scalar_one_or_none.return_value = session
    db.execute = AsyncMock(return_value=result)
    draft["sections"]["desconhecida"] = {}
    body = WizardSessionUpdate(title="Não salvar", section_data={"_questionnaire": draft})
    with pytest.raises(HTTPException) as error:
        if route == "patch":
            await projects.update_project(42, body, SimpleNamespace(id=7), db)
        else:
            await projects.save_draft(42, body, MagicMock(spec=Request), SimpleNamespace(id=7), db)
    assert error.value.status_code == 422
    assert session.section_data == original
    assert session.title == "Projeto"
    db.commit.assert_not_awaited()


@pytest.mark.asyncio
@pytest.mark.parametrize("route", ["patch", "save-draft"])
async def test_session_not_owned_returns_404_before_loading_definition(definition, draft, route):
    db = database(definition)
    result = MagicMock()
    result.scalar_one_or_none.return_value = None
    db.execute = AsyncMock(return_value=result)
    body = WizardSessionUpdate(section_data={"_questionnaire": draft})
    with pytest.raises(HTTPException) as error:
        if route == "patch":
            await projects.update_project(42, body, SimpleNamespace(id=99), db)
        else:
            await projects.save_draft(42, body, MagicMock(spec=Request), SimpleNamespace(id=99), db)
    assert error.value.status_code == 404
    assert db.execute.call_args.args[0].compile().params["user_id_1"] == 99
    db.get.assert_not_awaited()
    db.commit.assert_not_awaited()


@pytest.mark.asyncio
async def test_quality_check_keeps_form_out_of_document_prompt(draft):
    session = wizard({"background": "Contexto", "_questionnaire": draft})
    with patch("app.services.wizards.orchestrator.llm_gateway") as gateway:
        gateway.complete_json = AsyncMock(return_value=({"items": []}, None, None, None))
        await run_quality_check(session)
    prompt = gateway.complete_json.call_args.args[0]
    user_content = next(message["content"] for message in prompt if message["role"] == "user")
    assert "_questionnaire" not in user_content
    assert json.loads(user_content)["background"] == "Contexto"
