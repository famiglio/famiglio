"""The first code of the project: an example to replace with your own."""


def greet(name: str) -> str:
    """Return a greeting for a person, or for everyone when the name is empty."""
    return f"Hello, {name.strip() or 'world'}!"
