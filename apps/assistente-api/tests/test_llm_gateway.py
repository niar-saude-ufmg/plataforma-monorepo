import os
from types import SimpleNamespace
from unittest.mock import AsyncMock

import pytest

from app.core.config import Settings, get_settings
from app.services.llm.gateway import LLMGateway
from app.services.llm.gateway import LLMQuotaError
from unittest.mock import AsyncMock


@pytest.mark.asyncio
async def test_json_does_not_retry_when_quota_is_exhausted(monkeypatch):
    gateway = LLMGateway()
    complete = AsyncMock(side_effect=LLMQuotaError("Cota esgotada"))
    monkeypatch.setattr(gateway, "complete", complete)
    with pytest.raises(LLMQuotaError):
        await gateway.complete_json([{"role": "user", "content": "Teste"}])
    assert complete.await_count == 1


@pytest.fixture(autouse=True)
def reset_settings():
    get_settings.cache_clear()
    yield
    get_settings.cache_clear()


def test_model_uses_configured_remote_model(monkeypatch):
    monkeypatch.setenv("LOCAL_MODEL_ENABLED", "false")
    monkeypatch.setenv("ASSISTANT_LLM_MODEL", "gemini/modelo-teste")
    assert LLMGateway().model == "gemini/modelo-teste"


def test_model_switches_to_local_when_enabled(monkeypatch):
    monkeypatch.setenv("LOCAL_MODEL_ENABLED", "true")
    monkeypatch.setenv("LLM_MODEL_LOCAL", "ollama/llama3")
    gateway = LLMGateway()
    assert gateway.model == "ollama/llama3"
    monkeypatch.setenv("LOCAL_MODEL_ENABLED", "false")
    monkeypatch.setenv("ASSISTANT_LLM_MODEL", "gemini/modelo-remoto")
    get_settings.cache_clear()
    assert gateway.model == "gemini/modelo-remoto"


def test_assistant_uses_its_own_key(monkeypatch):
    monkeypatch.setenv("ASSISTANT_GOOGLE_API_KEY", "assistant-test-key")
    monkeypatch.setenv("GEMINI_API_KEY", "legacy-test-key")
    monkeypatch.setenv("GOOGLE_API_KEY", "rag-test-key")
    assert Settings(_env_file=None).assistant_google_api_key == "assistant-test-key"


def test_legacy_gemini_key_does_not_configure_the_assistant(monkeypatch):
    monkeypatch.delenv("ASSISTANT_GOOGLE_API_KEY", raising=False)
    monkeypatch.setenv("GEMINI_API_KEY", "legacy-test-key")
    assert Settings(_env_file=None).assistant_google_api_key == ""


def test_rag_key_does_not_configure_the_assistant(monkeypatch):
    monkeypatch.delenv("ASSISTANT_GOOGLE_API_KEY", raising=False)
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    monkeypatch.setenv("GOOGLE_API_KEY", "rag-test-key")
    monkeypatch.setenv("GOOGLE_GENAI_API_KEY", "rag-script-test-key")
    assert Settings(_env_file=None).assistant_google_api_key == ""


def test_gateway_adapts_the_assistant_key_to_sdk_names(monkeypatch):
    monkeypatch.setenv("ASSISTANT_GOOGLE_API_KEY", "assistant-test-key")
    monkeypatch.setenv("GOOGLE_API_KEY", "rag-test-key")
    monkeypatch.setenv("GEMINI_API_KEY", "legacy-test-key")
    LLMGateway()._apply_api_keys()
    assert os.environ["GEMINI_API_KEY"] == "assistant-test-key"
    assert os.environ["GOOGLE_API_KEY"] == "assistant-test-key"


@pytest.mark.asyncio
async def test_complete_json_preserves_structured_output(monkeypatch):
    monkeypatch.setenv("ASSISTANT_GOOGLE_API_KEY", "assistant-test-key")
    content = '{"items":[{"item":"Objetivos claros","passed":true,"note":""}]}'
    response = SimpleNamespace(
        choices=[SimpleNamespace(
            finish_reason="stop",
            message=SimpleNamespace(content=content),
        )],
        usage=SimpleNamespace(prompt_tokens=10, completion_tokens=12),
    )
    completion = AsyncMock(return_value=response)
    monkeypatch.setattr("app.services.llm.gateway.acompletion", completion)

    result, raw, _, _ = await LLMGateway().complete_json(
        [{"role": "user", "content": "avalie"}],
    )

    assert raw == content
    assert result == {"items": [{"item": "Objetivos claros", "passed": True, "note": ""}]}
    assert completion.await_count == 1


@pytest.mark.asyncio
async def test_complete_json_preserves_structured_output(monkeypatch):
    monkeypatch.setenv("ASSISTANT_GOOGLE_API_KEY", "assistant-test-key")
    content = '{"items":[{"item":"Objetivos claros","passed":true,"note":""}]}'
    response = SimpleNamespace(
        choices=[SimpleNamespace(
            finish_reason="stop",
            message=SimpleNamespace(content=content),
        )],
        usage=SimpleNamespace(prompt_tokens=10, completion_tokens=12),
    )
    completion = AsyncMock(return_value=response)
    monkeypatch.setattr("app.services.llm.gateway.acompletion", completion)

    result, raw, _, _ = await LLMGateway().complete_json(
        [{"role": "user", "content": "avalie"}],
    )

    assert raw == content
    assert result == {"items": [{"item": "Objetivos claros", "passed": True, "note": ""}]}
    assert completion.await_count == 1
