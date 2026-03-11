# SANI Workflow Compiler

Production-oriented intent-to-multi-agent workflow compiler scaffold.

## Monorepo Layout

- `apps/backend`: Encore TypeScript backend for intent compilation, blueprint storage, graph build, runtime execution.
- `apps/web`: Next.js + React Flow visual editor/debugger.
- `packages/blueprint-schema`: Source-of-truth JSON schema for workflow blueprint IR.
- `examples`: Sample blueprints.
- `docs`: Architecture and implementation docs.

## Quick Start

### Backend (Encore)

```bash
cd apps/backend
npm install
encore run
```

### Frontend

```bash
cd apps/web
npm install
npm run dev
```

Set API base in `apps/web/.env.local`:

```env
NEXT_PUBLIC_API_BASE=http://localhost:4000
```

## Core API Endpoints

- `POST /v1/compile`
- `POST /v1/blueprints`
- `GET /v1/blueprints/{blueprint_id}`
- `GET /v1/blueprints`
- `POST /v1/graph/build`
- `POST /v1/runs/start`
- `GET /v1/runs/{run_id}`
- `GET /v1/runs/{run_id}/events`
