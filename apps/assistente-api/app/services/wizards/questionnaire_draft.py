"""Persist questionnaire drafts inside the existing section_data envelope."""
from __future__ import annotations

from copy import deepcopy

from fastapi import HTTPException
from pydantic import ValidationError
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Questionnaire
from app.schemas.questionnaire import QuestionnaireAnswerError, QuestionnaireDraft, validate_questionnaire_draft

QUESTIONNAIRE_KEY = "_questionnaire"
PROJECT_FORM_ENABLED_KEY = "_project_form_enabled"


async def merge_project_section_data(db: AsyncSession, previous: dict, incoming: dict) -> dict:
    # Root keys are patched; an explicitly supplied questionnaire is a full answers snapshot.
    if PROJECT_FORM_ENABLED_KEY in incoming:
        if (PROJECT_FORM_ENABLED_KEY not in previous
                or type(incoming[PROJECT_FORM_ENABLED_KEY]) is not bool
                or incoming[PROJECT_FORM_ENABLED_KEY] != previous[PROJECT_FORM_ENABLED_KEY]):
            raise HTTPException(status_code=422, detail="O fluxo do formulário é definido pelo servidor na criação da sessão")
    if previous.get(PROJECT_FORM_ENABLED_KEY) is False and QUESTIONNAIRE_KEY in incoming:
        raise HTTPException(status_code=409, detail="Esta sessão foi iniciada sem a etapa de formulário")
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


async def get_active_project_questionnaire(db: AsyncSession):
    result = await db.execute(select(Questionnaire).where(
        Questionnaire.is_active.is_(True),
        Questionnaire.published_at.is_not(None),
        Questionnaire.definition_json.contains({"use_in_project": True}),
    ).limit(2))
    items = result.scalars().all()
    if len(items) > 1:
        raise HTTPException(status_code=409, detail="Existe mais de um formulário ativo configurado para o projeto")
    return items[0] if items else None
