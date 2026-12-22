"""Problems the user can put right. main.py turns them into responses."""


class NotFoundError(Exception):
    def __init__(self, what: str):
        super().__init__(f"This {what} no longer exists.")


class FieldError(Exception):
    """A value that can't be accepted, with the field it belongs to."""

    def __init__(self, field: str, message: str):
        super().__init__(message)
        self.field = field
