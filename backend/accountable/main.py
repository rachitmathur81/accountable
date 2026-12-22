"""Puts the app together."""

import logging
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from accountable import config, seed
from accountable.db import make_engine
from accountable.errors import FieldError, NotFoundError
from accountable.routers import activities, contacts, dashboard, deals, organizations, stages

logger = logging.getLogger("uvicorn.error")

# Plain words for the most common mistakes. Our own validators already write their messages.
MESSAGES = {
    "missing": "This is needed.",
    "string_too_short": "This is needed.",
    "string_too_long": "Use {max_length} characters or fewer.",
    "int_parsing": "Enter a whole number.",
    "int_from_float": "Enter a whole number.",
    "int_type": "Enter a whole number.",
    "greater_than_equal": "Enter {ge} or more.",
    "less_than_equal": "Enter {le} or less.",
    "date_parsing": "Enter a date.",
    "date_from_datetime_parsing": "Enter a date.",
    "date_type": "Enter a date.",
    "enum": "Choose one from the list.",
}


def create_app(database_url: str | None = None) -> FastAPI:
    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        app.state.engine = make_engine(database_url or config.database_url())
        seed.prepare(app.state.engine)
        yield
        app.state.engine.dispose()

    app = FastAPI(title="Accountable", lifespan=lifespan)
    for module in (organizations, contacts, deals, activities, stages, dashboard):
        app.include_router(module.router, prefix="/api")

    @app.exception_handler(RequestValidationError)
    async def invalid_input(_request: Request, error: RequestValidationError) -> JSONResponse:
        return problems({_field(e): _message(e) for e in reversed(error.errors())})

    @app.exception_handler(FieldError)
    async def field_error(_request: Request, error: FieldError) -> JSONResponse:
        return problems({error.field: str(error)})

    @app.exception_handler(NotFoundError)
    async def not_found(_request: Request, error: NotFoundError) -> JSONResponse:
        return JSONResponse({"message": str(error)}, status_code=404)

    @app.exception_handler(Exception)
    async def unexpected(request: Request, error: Exception) -> JSONResponse:
        logger.error("%s %s failed", request.method, request.url.path, exc_info=error)
        return JSONResponse({"message": "Something went wrong. Try again."}, status_code=500)

    return app


def problems(errors: dict[str, str]) -> JSONResponse:
    message = "Some details need correcting."
    return JSONResponse({"message": message, "errors": errors}, status_code=422)


def _field(error: dict) -> str:
    return str(error["loc"][-1])


def _message(error: dict) -> str:
    if error["type"] == "value_error":
        return str(error["ctx"]["error"])
    template = MESSAGES.get(error["type"])
    return template.format(**error.get("ctx", {})) if template else f"{error['msg']}."


app = create_app()
