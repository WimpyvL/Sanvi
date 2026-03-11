from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes_blueprints import router as blueprints_router
from app.api.routes_compile import router as compile_router
from app.api.routes_graph import router as graph_router
from app.api.routes_runs import router as runs_router
from app.config import settings

app = FastAPI(title=settings.app_name)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(compile_router)
app.include_router(blueprints_router)
app.include_router(graph_router)
app.include_router(runs_router)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}
