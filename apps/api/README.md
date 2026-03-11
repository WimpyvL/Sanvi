# API

Core modules:
- `services/intent_compiler.py`: NL intent to `WorkflowBlueprint`
- `services/graph_builder.py`: blueprint to executable DAG
- `services/runtime.py`: run executor, state transitions, traces
- `services/storage.py`: storage abstraction (in-memory MVP)
- `adapters/*`: pluggable model/tool/memory adapters
