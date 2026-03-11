# Example Prompt -> Blueprint Transformation

## Prompt

"Build me a research team with a planner, researcher, critic, and summarizer. Add a verifier after the researcher. If confidence is low, route to human review."

## Compiler Output Decisions

- Stage 1 Role Assignment
  - agents: planner, researcher, verifier, critic, summarizer
- Stage 2 Topology
  - `plan -> research -> verify -> critic -> confidence_check -> (human_review | summarize)`
- Stage 3 Semantic Completion
  - planner bound to strong model
  - execution/critique/verifier bound to cheap model
  - condition rule: `confidence < 0.65`
  - human gate with SLA and fallback route

## Example API Call

```bash
curl -X POST http://localhost:8000/v1/compile \
  -H "Content-Type: application/json" \
  -d '{"intent":"Build me a research team with a planner, researcher, critic, and summarizer. Add a verifier after the researcher. If confidence is low, route to human review."}'
```
