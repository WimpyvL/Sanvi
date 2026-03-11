from typing import Any

from app.adapters.interfaces import ModelProvider


class MockModelProvider(ModelProvider):
    def invoke(self, model: str, system_prompt: str, user_prompt: str, context: dict[str, Any]) -> dict[str, Any]:
        return {
            "model": model,
            "response": f"[{model}] {system_prompt[:30]} :: {user_prompt[:120]}",
            "confidence": 0.72,
            "context_keys": list(context.keys()),
        }
