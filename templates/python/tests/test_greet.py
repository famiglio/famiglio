"""Tests of the greeting."""

import pytest

from greet import greet


@pytest.mark.parametrize(
    ("name", "expected"),
    [
        ("Luna", "Hello, Luna!"),
        ("  Luna ", "Hello, Luna!"),
        ("", "Hello, world!"),
        ("  ", "Hello, world!"),
    ],
)
def test_greet(name: str, expected: str) -> None:
    assert greet(name) == expected
