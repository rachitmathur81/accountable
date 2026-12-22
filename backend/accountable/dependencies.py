"""What a request is given. The one place a request gets its database connection, and where a
signed-in user can be added."""

from collections.abc import Iterator
from typing import Annotated

from fastapi import Depends, Request
from sqlalchemy import Connection


def get_connection(request: Request) -> Iterator[Connection]:
    """One transaction for each request: saved if it succeeds, undone if it fails."""
    with request.app.state.engine.begin() as connection:
        yield connection


# scope="function" saves the transaction before the response is sent. Otherwise the browser could
# ask for the new data before it's there.
Db = Annotated[Connection, Depends(get_connection, scope="function")]
