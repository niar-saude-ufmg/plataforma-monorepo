"""Partial questionnaire answers validated against the immutable published definition."""
from __future__ import annotations

from typing import Annotated, Any, Optional

from pydantic import BaseModel, ConfigDict, Field, StringConstraints

StableId = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)]
AnswerText = Annotated[str, StringConstraints(max_length=20000)]


class QuestionnaireDraft(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)

    questionnaire_id: int = Field(gt=0)
    sections: dict[str, Any]


class TableRow(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)

    id: StableId
    values: dict[str, AnswerText]
    selected: Optional[bool] = None


class SectionOccurrence(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)

    id: StableId
    description: AnswerText
    answers: dict[str, Any]


class QuestionnaireAnswerError(ValueError):
    def __init__(self, message: str, path: list[str | int]):
        super().__init__(message)
        self.path = path


def _fail(message: str, path: list[str | int]):
    raise QuestionnaireAnswerError(message, path)


def _object(value: Any, path: list[str | int]) -> dict:
    if not isinstance(value, dict):
        _fail("Esperado objeto de respostas", path)
    return value


def _text(value: Any, path: list[str | int]) -> str:
    if not isinstance(value, str) or len(value) > 20000:
        _fail("Esperado texto com no máximo 20000 caracteres", path)
    return value


def _answers(items: list[dict], value: Any, path: list[str | int]) -> dict:
    answers = _object(value, path)
    known = {item["id"]: item for item in items}
    result = {}
    for key, answer in answers.items():
        if key not in known:
            _fail("Questão ou campo não pertence à definição", [*path, key])
        result[key] = _item_answer(known[key], answer, [*path, key])
    return result


def _table_answer(item: dict, value: Any, path: list[str | int]) -> list[dict]:
    if not isinstance(value, list) or len(value) > 1000:
        _fail("Esperada lista com no máximo 1000 linhas", path)
    columns = {column["id"] for column in item["columns"]}
    reference = item.get("reference")
    seen = set()
    display_ids = set()
    rows = []
    for index, raw in enumerate(value):
        row_path = [*path, index]
        raw = _object(raw, row_path)
        if "selected" in raw and (not reference or not isinstance(raw["selected"], bool)):
            _fail("Seleção só é permitida em tabelas disponibilizadas como referência e deve ser booleana", [*row_path, "selected"])
        row = TableRow.model_validate(raw).model_dump(exclude_unset=True)
        if row["id"] in seen:
            _fail("As linhas precisam ter IDs únicos", [*row_path, "id"])
        seen.add(row["id"])
        for key in row["values"]:
            if key not in columns:
                _fail("Coluna não pertence à tabela", [*row_path, "values", key])
        if reference:
            identity = row["values"].get(reference["id_column"], "").strip()
            description = row["values"].get(reference["value_column"], "").strip()
            if identity and identity in display_ids:
                _fail("A identificação não pode se repetir na tabela", [*row_path, "values", reference["id_column"]])
            if identity:
                display_ids.add(identity)
            if row.get("selected") and (not identity or not description):
                _fail("Preencha identificação e descrição antes de selecionar a linha", [*row_path, "values"])
        rows.append(row)
    return rows


def _item_answer(item: dict, value: Any, path: list[str | int]) -> Any:
    kind = item["type"]
    if kind == "group":
        return _answers(item["fields"], value, path)
    if kind == "table":
        return _table_answer(item, value, path)
    if kind in ("text", "textarea"):
        return _text(value, path)
    options = {option["id"] for option in item["options"]}
    if kind == "checkbox":
        if not isinstance(value, list) or any(not isinstance(entry, str) or entry not in options for entry in value):
            _fail("Alternativa não pertence à questão", path)
        if len(set(value)) != len(value):
            _fail("Alternativas não podem se repetir", path)
        return value
    if not isinstance(value, str) or (value != "" and value not in options):
        _fail("Alternativa não pertence à questão", path)
    return value


def validate_questionnaire_draft(definition: dict, raw: Any) -> dict:
    """Same draft rules as @niar/contracts: partial answers, stable IDs, selected source rows."""
    draft = QuestionnaireDraft.model_validate(raw).model_dump()
    definitions = {section["id"]: section for section in definition["sections"]}
    validated = {}
    for section_id, value in draft["sections"].items():
        path = ["sections", section_id]
        if section_id not in definitions:
            _fail("Seção não pertence à definição", path)
        section = definitions[section_id]
        if not section.get("reference"):
            validated[section_id] = _answers(section["questions"], value, path)
            continue
        if not isinstance(value, list) or len(value) > 1000:
            _fail("Esperada lista de ocorrências da seção", path)
        occurrences = []
        seen = set()
        for index, raw_occurrence in enumerate(value):
            occurrence = SectionOccurrence.model_validate(raw_occurrence).model_dump()
            if occurrence["id"] in seen:
                _fail("Os IDs das ocorrências não podem se repetir", [*path, index, "id"])
            seen.add(occurrence["id"])
            occurrence["answers"] = _answers(section["questions"], occurrence["answers"], [*path, index, "answers"])
            occurrences.append(occurrence)
        validated[section_id] = occurrences

    for section_id, occurrences in validated.items():
        section = definitions[section_id]
        if not section.get("reference"):
            continue
        table_id = section["reference"]["table_id"]
        selected = {}
        for source in definition["sections"]:
            for item in source["questions"]:
                if item["type"] != "table" or item["id"] != table_id or not item.get("reference"):
                    continue
                answers = validated.get(source["id"], {})
                rows = answers.get(table_id, []) if isinstance(answers, dict) else []
                selected = {row["id"]: row["values"].get(item["reference"]["value_column"], "") for row in rows if row.get("selected")}
        for index, occurrence in enumerate(occurrences):
            path = ["sections", section_id, index]
            if occurrence["id"] not in selected:
                _fail("A ocorrência deve corresponder a uma linha selecionada na origem", [*path, "id"])
            if occurrence["description"] != selected[occurrence["id"]]:
                _fail("A descrição deve corresponder à coluna configurada na origem", [*path, "description"])
    draft["sections"] = validated
    return draft
