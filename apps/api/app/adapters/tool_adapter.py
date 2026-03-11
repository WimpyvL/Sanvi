from app.adapters.interfaces import ToolAdapter


class MockToolAdapter(ToolAdapter):
    def execute(self, tool_name: str, payload: dict, config: dict) -> dict:
        return {
            "tool": tool_name,
            "payload": payload,
            "config": config,
            "result": "ok",
        }
