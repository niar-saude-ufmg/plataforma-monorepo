from app.models import ProjectSectionTemplate, ProjectVersion, WizardSession


def test_project_section_template_uses_admin_schema():
    assert ProjectSectionTemplate.__table__.fullname == "admin.project_section_templates"


def test_project_records_reference_the_admin_section_template():
    expected_target = "admin.project_section_templates.id"

    assert next(iter(WizardSession.project_section_template_id.property.columns[0].foreign_keys)).target_fullname == expected_target
    assert next(iter(ProjectVersion.project_section_template_id.property.columns[0].foreign_keys)).target_fullname == expected_target
