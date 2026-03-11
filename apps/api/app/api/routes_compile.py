from fastapi import APIRouter

from app.models.blueprint import CompileIntentRequest, CompileIntentResponse
from app.services.intent_compiler import intent_compiler

router = APIRouter(prefix="/v1", tags=["compile"])


@router.post("/compile", response_model=CompileIntentResponse)
def compile_intent(req: CompileIntentRequest) -> CompileIntentResponse:
    return intent_compiler.compile(req)
