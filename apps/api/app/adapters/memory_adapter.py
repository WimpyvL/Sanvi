from app.adapters.interfaces import MemoryAdapter


class InMemoryContextStore(MemoryAdapter):
    def __init__(self) -> None:
        self._store: dict[str, dict[str, dict]] = {}

    def load(self, namespace: str, key: str) -> dict:
        return self._store.get(namespace, {}).get(key, {})

    def save(self, namespace: str, key: str, payload: dict) -> None:
        self._store.setdefault(namespace, {})[key] = payload
