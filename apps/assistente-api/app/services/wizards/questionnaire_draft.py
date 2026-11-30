"""Persist questionnaire drafts inside the existing section_data envelope."""
from __future__ import annotations

from copy import deepcopy

from fastapi import HTTPException
from pydantic import ValidationError
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Questionnaire
from app.schemas.questionnaire import QuestionnaireAnswerError, QuestionnaireDraft, validate_questionnaire_draft

QUESTIONNAIRE_KEY = "_questionnaire"


async def merge_project_section_data(db: AsyncSession, previous: dict, incoming: dict) -> dict:
    # Root keys are patched; an explicitly supplied questionnaire is a full answers snapshot.
    merged = deepcopy(previous)
    if QUESTIONNAIRE_KEY not in incoming:
        merged.update(incoming)
        return merged
    raw = incoming[QUESTIONNAIRE_KEY]
    try:
        draft = QuestionnaireDraft.model_validate(raw)
    except ValidationError as exc:
        raise HTTPException(status_code=422, detail=exc.errors(include_input=False, include_url=False)) from exc
    existing = previous.get(QUESTIONNAIRE_KEY)
    if isinstance(existing, dict) and existing.get("questionnaire_id") != draft.questionnaire_id:
        raise HTTPException(status_code=409, detail="O rascunho deve manter a versão do questionário já vinculada")
    questionnaire = await db.get(Questionnaire, draft.questionnaire_id)
    if questionnaire is None:
        raise HTTPException(status_code=404, detail="Questionário não encontrado")
    if not questionnaire.published_at or (existing is None and not questionnaire.is_active):
        raise HTTPException(status_code=409, detail="O primeiro preenchimento exige um questionário ativo e publicado")
    try:
        validated = validate_questionnaire_draft(questionnaire.definition_json, raw)
    except ValidationError as exc:
        raise HTTPException(status_code=422, detail=exc.errors(include_input=False, include_url=False)) from exc
    except QuestionnaireAnswerError as exc:
        raise HTTPException(status_code=422, detail=[{
            "loc": ["body", "section_data", QUESTIONNAIRE_KEY, *exc.path],
            "msg": str(exc), "type": "value_error",
        }]) from exc
    merged.update(incoming)
    merged[QUESTIONNAIRE_KEY] = validated
    return merged
