import json
from datetime import datetime, timezone
from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock, patch

import pytest
from fastapi import HTTPException

from app.api import projects
from app.models import Questionnaire
from app.schemas import WizardSessionCreate
from app.services.wizards.questionnaire_draft import get_active_project_questionnaire, merge_project_section_data


def record(active=True):
    return Questionnaire(id=12, questionnaire_key="chave_configurada", version=2, title="Formulário",
        definition_json={"key": "chave_configurada", "version": 2, "title": "Formulário", "use_in_project": True, "sections": []},
        is_active=active, published_at=datetime.now(timezone.utc))


def result(item=None, items=None):
    response = MagicMock()
    response.scalar_one_or_none.return_value = item
    response.scalars.return_value.all.return_value = items or []
    return response


@pytest.mark.asyncio
async def test_lookup_uses_active_published_flag_instead_of_a_fixed_key():
    db = MagicMock()
    form = record()
    db.execute = AsyncMock(return_value=result(items=[form]))
    assert await get_active_project_questionnaire(db) is form
    query = db.execute.call_args.args[0]
    assert "questionnaire_key =" not in str(query)
    assert {"use_in_project": True} in query.compile().params.values()
    assert "is_active IS true" in str(query)
    assert "published_at IS NOT NULL" in str(query)


@pytest.mark.asyncio
async def test_no_matching_form_and_ambiguous_configuration():
    db = MagicMock()
    db.execute = AsyncMock(return_value=result())
    assert await get_active_project_questionnaire(db) is None
    db.execute.return_value = result(items=[record(), record()])
    with pytest.raises(HTTPException) as error:
        await get_active_project_questionnaire(db)
    assert error.value.status_code == 409


@pytest.mark.asyncio
@pytest.mark.parametrize("enabled", [False, True])
async def test_new_session_pins_the_configuration_at_creation(enabled):
    db = MagicMock()
    db.execute = AsyncMock(return_value=result(SimpleNamespace(id=5)))
    db.commit = AsyncMock()
    db.add = MagicMock()
    form = record() if enabled else None
    def saved_response(session):
        return json.loads(db.add.call_args.args[0].section_data)
    with patch.object(projects, "get_active_project_questionnaire", new=AsyncMock(return_value=form)), patch.object(projects, "_session_out", side_effect=saved_response):
        output = await projects.create_project(WizardSessionCreate(wizard_type="project_doc", title="Pesquisa"), SimpleNamespace(id=7), db)
    assert output["_project_form_enabled"] is enabled
    if enabled:
        assert output["_questionnaire"] == {"questionnaire_id": 12, "sections": {}}
    else:
        assert "_questionnaire" not in output


@pytest.mark.asyncio
async def test_existing_session_returns_its_bound_definition_even_after_deactivation():
    session = SimpleNamespace(section_data=json.dumps({"_questionnaire": {"questionnaire_id": 12, "sections": {}}}))
    db = MagicMock()
    db.get = AsyncMock(return_value=record(active=False))
    with patch.object(projects, "_get_project_doc_session", new=AsyncMock(return_value=session)) as owned:
        response = await projects.get_project_questionnaire(42, SimpleNamespace(id=7), db)
    owned.assert_awaited_once_with(db, 42, 7)
    assert response.id == 12
    assert response.key == "chave_configurada"
    assert response.version == 2
    assert response.is_active is False


@pytest.mark.asyncio
async def test_old_session_without_form_does_not_adopt_the_current_active_form():
    db = MagicMock()
    db.get = AsyncMock()
    with patch.object(projects, "_get_project_doc_session", new=AsyncMock(return_value=SimpleNamespace(section_data="{}"))):
        assert await projects.get_project_questionnaire(42, SimpleNamespace(id=7), db) is None
    db.get.assert_not_awaited()


@pytest.mark.asyncio
async def test_client_cannot_enable_the_form_or_attach_it_to_a_session_created_without_it():
    db = MagicMock()
    for incoming in [
        {"_project_form_enabled": True},
        {"_project_form_enabled": 0},
        {"_questionnaire": {"questionnaire_id": 12, "sections": {}}},
    ]:
        with pytest.raises(HTTPException):
            await merge_project_section_data(db, {"_project_form_enabled": False}, incoming)
    assert await merge_project_section_data(db, {"_project_form_enabled": False}, {"_project_form_enabled": False, "background": "Texto"}) == {"_project_form_enabled": False, "background": "Texto"}


@pytest.mark.asyncio
@pytest.mark.parametrize("configured", [False, True])
async def test_preview_active_form_without_creating_a_session(configured):
    db = MagicMock()
    form = record() if configured else None
    db.execute = AsyncMock(return_value=result(items=[form] if form else []))
    response = await projects.get_active_questionnaire(SimpleNamespace(id=7), db)
    if configured:
        assert response.id == 12
        assert response.is_active is True
        assert response.use_in_project is True
        assert response.published_at is not None
    else:
        assert response is None
    db.add.assert_not_called()
    db.commit.assert_not_called()


@pytest.mark.asyncio
async def test_preview_does_not_hide_ambiguous_form_configuration():
    db = MagicMock()
    db.execute = AsyncMock(return_value=result(items=[record(), record()]))
    with pytest.raises(HTTPException) as error:
        await projects.get_active_questionnaire(SimpleNamespace(id=7), db)
    assert error.value.status_code == 409
