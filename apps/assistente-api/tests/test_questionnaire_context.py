from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock, patch

import pytest

from app.services.wizards.questionnaire_context import (
    format_questionnaire_context,
    get_questionnaire_context,
)
from app.services.wizards.orchestrator import run_doc_intake


def test_format_questionnaire_context_uses_dynamic_sections_and_repeated_answers():
    definition = {
        "title": "FIAR versão variável",
        "sections": [
            {
                "id": "section_with_a_new_name",
                "title": "Objetivo do projeto",
                "questions": [
                    {"id": "objective", "type": "textarea", "label": "Objetivo informado"},
                    {
                        "id": "approach",
                        "type": "radio",
                        "label": "Abordagem",
                        "options": [
                            {"id": "predict", "value": "Predição"},
                            {"id": "describe", "value": "Descrição"},
                        ],
                    },
                    {"id": "unused", "type": "text", "label": "Campo não respondido"},
                ],
            },
            {
                "id": "repeatable_custom_section",
                "title": "Tarefas",
                "reference": {"table_id": "tasks"},
                "questions": [
                    {"id": "data_source", "type": "textarea", "label": "Fonte de dados"},
                ],
            },
        ],
    }
    draft = {
        "sections": {
            "section_with_a_new_name": {
                "objective": "Estimar risco de reinternação.",
                "approach": "predict",
                "unused": "",
            },
            "repeatable_custom_section": [
                {
                    "id": "task-1",
                    "description": "Predição de reinternação",
                    "answers": {"data_source": "Dados de internação"},
                },
                {
                    "id": "task-2",
                    "description": "Tarefa ainda sem respostas",
                    "answers": {"data_source": ""},
                },
            ],
        },
    }

    context = format_questionnaire_context(definition, draft)

    assert "Objetivo do projeto" in context
    assert "Estimar risco de reinternação." in context
    assert "Abordagem: Predição" in context
    assert "Tarefas" in context
    assert "Predição de reinternação" in context
    assert "Fonte de dados: Dados de internação" in context
    assert "Campo não respondido" not in context


@pytest.mark.asyncio
async def test_get_questionnaire_context_loads_the_questionnaire_version_from_draft():
    questionnaire = SimpleNamespace(
        published_at="2026-12-01T00:00:00Z",
        definition_json={
            "title": "Formulário",
            "sections": [
                {
                    "id": "section-v2",
                    "title": "Contexto",
                    "questions": [{"id": "goal", "type": "text", "label": "Objetivo"}],
                },
            ],
        },
    )
    db = MagicMock()
    db.get = AsyncMock(return_value=questionnaire)

    context = await get_questionnaire_context(
        db,
        {"_questionnaire": {"questionnaire_id": 42, "sections": {"section-v2": {"goal": "Avaliar risco."}}}},
    )

    db.get.assert_awaited_once()
    assert "Avaliar risco." in context


@pytest.mark.asyncio
async def test_project_chat_includes_questionnaire_context_for_researcher_questions():
    session = SimpleNamespace(
        section_data='{"_current_section": "background", "_questionnaire": {"questionnaire_id": 42, "sections": {}}}',
        messages=[],
        llm_model_used="",
    )
    questionnaire = SimpleNamespace(
        published_at="2026-12-01T00:00:00Z",
        definition_json={
            "title": "FIAR",
            "sections": [
                {
                    "id": "part_a",
                    "title": "Objetivo",
                    "questions": [{"id": "objective", "type": "textarea", "label": "Objetivo do projeto"}],
                },
            ],
        },
    )
    session.section_data = (
        '{"_current_section": "background", "_questionnaire": '
        '{"questionnaire_id": 42, "sections": {"part_a": {"objective": "Estudar reinternações."}}}}'
    )
    db = MagicMock()
    db.get = AsyncMock(return_value=questionnaire)
    captured = []

    async def fake_complete(messages, **kwargs):
        captured.extend(messages)
        return "Resposta", None, None

    with patch("app.services.wizards.orchestrator.llm_gateway") as gateway:
        gateway.complete = AsyncMock(side_effect=fake_complete)
        gateway.model = "test-model"
        await run_doc_intake(db, session, "Qual objetivo informei?")

    combined = "\n".join(message["content"] for message in captured)
    assert "Estudar reinternações." in combined
