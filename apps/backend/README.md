# Encore Backend

Run locally:

```bash
cd apps/backend
npm install
encore run
```

Core services:
- `intent`: NL intent to workflow blueprint
- `blueprints`: blueprint CRUD + persistence
- `graph`: blueprint to executable graph
- `runtime`: run execution and state transitions
- `observability`: run events
