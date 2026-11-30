"""Render a filled artifact from its configured definition, without FIAR-specific keys."""
from __future__ import annotations

from datetime import datetime, timezone
from docx import Document


def _information(doc, item):
    information = item.get("information")
    if information:
        paragraph = doc.add_paragraph()
        if information.get("title"):
            paragraph.add_run(information["title"] + ": ").bold = True
        paragraph.add_run(information["content"])


def _item(doc, item, answer, level):
    title = " · ".join(part for part in (item.get("index"), item.get("title")) if part)
    label = item.get("label", "")
    if title:
        doc.add_heading(title, level=min(level, 4))
    if label:
        doc.add_paragraph(label)
    _information(doc, item)
    if item["type"] == "group":
        answers = answer or {}
        for field in item["fields"]:
            _item(doc, field, answers.get(field["id"]), level + 1)
    elif item["type"] == "table":
        columns = item["columns"]
        reference = item.get("reference")
        table = doc.add_table(rows=1, cols=len(columns) + bool(reference))
        table.style = "Table Grid"
        for index, column in enumerate(columns):
            table.rows[0].cells[index].text = column["label"]
        if reference:
            table.rows[0].cells[-1].text = "Aplicar"
        for row in answer or []:
            cells = table.add_row().cells
            for index, column in enumerate(columns):
                cells[index].text = row["values"].get(column["id"], "")
            if reference:
                cells[-1].text = "Sim" if row.get("selected") else "Não"
        if not answer:
            doc.add_paragraph("[Não informado]")
    elif item["type"] in ("radio", "checkbox", "select"):
        options = {option["id"]: option["value"] for option in item["options"]}
        choices = answer if isinstance(answer, list) else [answer] if answer else []
        doc.add_paragraph("; ".join(options[choice] for choice in choices) if choices else "[Não informado]")
    else:
        doc.add_paragraph(answer or "[Não informado]")


def build_questionnaire_doc(*, definition: dict, draft: dict, project_title: str, user_email: str):
    doc = Document()
    doc.add_heading(definition["title"], level=0)
    doc.add_paragraph(f"Projeto: {project_title}")
    doc.add_paragraph(f"Autor: {user_email}")
    doc.add_paragraph(f"Versão do formulário: {definition['version']}.0 · ID: {draft['questionnaire_id']}")
    doc.add_paragraph(f"Submetido em: {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M UTC')}")
    _information(doc, definition)
    for section in definition["sections"]:
        doc.add_heading(" · ".join(part for part in (section.get("index"), section["title"]) if part), level=1)
        if section.get("description"):
            doc.add_paragraph(section["description"])
        answers = draft["sections"].get(section["id"])
        if section.get("reference"):
            for occurrence in answers or []:
                doc.add_heading(occurrence["description"], level=2)
                for item in section["questions"]:
                    _item(doc, item, occurrence["answers"].get(item["id"]), 3)
            if not answers:
                doc.add_paragraph("[Nenhuma ocorrência preenchida]")
        else:
            for item in section["questions"]:
                _item(doc, item, (answers or {}).get(item["id"]), 2)
    return doc
