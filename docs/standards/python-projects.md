---
id: python-projects
title: Python projects
summary: Every Python project is managed with uv, linted and formatted with Ruff, type-checked with mypy and tested with pytest, from the first commit.
prefix: PY
labels: [python, code, tooling]
skills: [bootstrap-python-project]
status: draft
---

# Python projects

## Decision

Every Famiglio Python project is managed with
[uv](https://docs.astral.sh/uv/): `pyproject.toml` declares it, `uv.lock`
locks it, and `.python-version` pins the interpreter. A library uses the src
layout. [Ruff](https://docs.astral.sh/ruff/) lints and formats, mypy
type-checks in strict mode, and pytest runs the tests, from the first commit,
in Lefthook hooks and in CI. Releases are versioned with commitizen.

## Why

One tool for Python versions, dependencies and environments replaces pip,
virtualenv, pip-tools and pyenv, and its lock file gives the same packages on
every computer and in CI. Ruff replaces Flake8, isort, pyupgrade and Black,
and runs in a fraction of a second, so it fits in a hook. Adding checks on
the first day costs nothing; adding them later means fixing hundreds of files
at once. The src layout makes the tests run against the installed package,
not the folder.

## Requirements

### Project

- **PY-1** (must) Manage the project with uv. Never mix it with
  `requirements.txt`, Poetry or pip installs in the same project.
- **PY-2** (must) Pin the interpreter in `.python-version`, and set
  `requires-python` to the oldest version that the code supports.
- **PY-3** (must) Commit `uv.lock`, ignore `.venv/`, and install in CI with
  `uv sync --locked` (DP-2).
- **PY-4** (must) Add and remove dependencies with `uv add` and `uv remove`,
  never by editing the lock file.
- **PY-5** (must) Wait before installing new releases, with
  `exclude-newer = '3 days'` in `[tool.uv]` (DP-7).
- **PY-6** (must) Pin a Git source to a full commit SHA in
  `[tool.uv.sources]`, never to a branch.
- **PY-7** (should) Use the src layout, with a `py.typed` marker, for a
  library or a tool published to PyPI.

### Checks

- **PY-8** (must) Lint and format with Ruff, pinned in the dev group, and
  never run Black or isort next to it.
- **PY-9** (must) Select the Ruff rule families explicitly, at least `E`,
  `W`, `F`, `I`, `B`, `UP`, `SIM`, `PGH` and `RUF`. Never select `ALL`.
- **PY-10** (must not) Write a bare `# noqa`. Name the rule and the reason,
  or use `per-file-ignores` (QC-9).
- **PY-11** (must) Type-check with mypy in strict mode, and test with pytest
  in strict mode (TT-9), with the tests in `tests/` named `test_*.py`.
- **PY-12** (must) Run Ruff on the staged files before each commit, and every
  check on every file in CI (QC-11, QC-13).

## Adopt it

- Version and publish the project as the [releases](./releases.md) standard
  says, with commitizen and trusted publishing.
- In VS Code, format Python with the `charliermarsh.ruff` extension.
- Agents follow the same steps as people, with the
  `bootstrap-python-project` skill.

| Command             | Use                                                        |
| ------------------- | ---------------------------------------------------------- |
| `uv sync --locked`  | Install, and fail if `uv.lock` does not match the project. |
| `uv run --frozen x` | Run `x` with the locked packages, without checking again.  |
| `uv lock --upgrade` | Update every package, in a separate pull request.          |
| `uvx tool`          | Run a tool once, outside the project.                      |

## Examples

`pyproject.toml`:

```toml
[tool.uv]
exclude-newer = '3 days'

[tool.ruff]
line-length = 100

[tool.ruff.lint]
select = ['E', 'W', 'F', 'I', 'B', 'UP', 'SIM', 'PGH', 'RUF']

[tool.mypy]
strict = true

[tool.pytest]
testpaths = ['tests']
strict = true
```

```python
import readline  # noqa: F401 - imported for its side effect on input()
```

Breaks the standard: a `requirements.txt` next to `uv.lock` (PY-1),
`pip install` in CI (PY-3), and `select = ['ALL']` (PY-9).

## Exceptions

A Node.js repository that needs only a few Python tools may install them
with pnpm instead of uv, pinned exactly, as the
[dependencies](./dependencies.md) standard says.

## Related

- [Dependencies](./dependencies.md): the lock file and the release delay.
- [Testing](./testing.md): pytest and its coverage.
- [Quality checks](./quality-checks.md): the hooks and CI.
- [Releases](./releases.md): commitizen and PyPI.
