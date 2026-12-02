from unittest.mock import AsyncMock

import pytest

from app.core.config import Settings
from app.services.llm import status


@pytest.mark.asyncio
@pytest.mark.parametrize("env_kind", ["absent", "existing", "missing"])
async def test_diagnostic_supports_environment_without_dotenv(monkeypatch, tmp_path, env_kind):
    env_file = None if env_kind == "absent" else tmp_path / ".env"
    if env_kind == "existing":
        env_file.write_text("")
    settings = Settings(_env_file=None, assistant_google_api_key="test-key")
    monkeypatch.setattr(status, "_ENV_FILE", env_file)
    monkeypatch.setattr(status, "get_settings", lambda: settings)
    complete = AsyncMock(return_value=("OK", None, None))
    monkeypatch.setattr(status.llm_gateway, "complete", complete)

    result = await status.check_llm_status()

    assert result["env_file"] == (str(env_file) if env_file is not None else None)
    assert result["env_file_exists"] is (env_kind == "existing")
    assert result["gemini_api_key_set"] is True
    assert result["ok"] is True
    complete.assert_awaited_once()
