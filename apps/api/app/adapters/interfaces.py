from __future__ import annotations

from abc import ABC, abstractmethod
from typing import Any


class ModelProvider(ABC):
    @abstractmethod
    def invoke(self, model: str, system_prompt: str, user_prompt: str, context: dict[str, Any]) -> dict[str, Any]:
        raise NotImplementedError


class ToolAdapter(ABC):
    @abstractmethod
    def execute(self, tool_name: str, payload: dict[str, Any], config: dict[str, Any]) -> dict[str, Any]:
        raise NotImplementedError


class MemoryAdapter(ABC):
    @abstractmethod
    def load(self, namespace: str, key: str) -> dict[str, Any]:
        raise NotImplementedError

    @abstractmethod
    def save(self, namespace: str, key: str, payload: dict[str, Any]) -> None:
        raise NotImplementedError
