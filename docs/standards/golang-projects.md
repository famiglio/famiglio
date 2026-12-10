---
id: golang-projects
title: Go projects
summary: Every Go project is a module with a pinned toolchain, formatted with gofmt, linted with golangci-lint, tested with the race detector and checked with govulncheck.
prefix: GO
labels: [golang, code, tooling]
skills: [bootstrap-go-project]
status: draft
---

# Go projects

## Decision

Every Famiglio Go project is a Go module: `go.mod` declares it and pins the
toolchain, and `go.sum` locks the checksums of its dependencies. gofmt
formats the code, `go vet` and [golangci-lint](https://golangci-lint.run/)
lint it, `go test -race` runs the tests, and
[govulncheck](https://go.dev/doc/security/vuln/) checks the dependencies, in
CI on every pull request. Commands live in `cmd/`, private code in
`internal/`, and errors are wrapped with their cause.

## Why

The `go` and `toolchain` lines of `go.mod` make every computer and CI build
with the same compiler, and `go.sum` stops a changed dependency from building
silently. One formatter ends every debate about layout, and Go code that is
not gofmt-formatted looks wrong to every Go developer. The race detector
finds data races that no review catches. govulncheck reports only the
vulnerabilities that the code can reach, so its findings are worth fixing.
`internal/` lets the compiler enforce what is private, instead of a naming
convention.

## Requirements

### Module

- **GO-1** (must) Set the `go` line of `go.mod` to the oldest Go version that
  the code supports. Pin the exact local and CI toolchain outside the
  `toolchain` directive (RB-4).
- **GO-2** (must) Commit `go.mod` and `go.sum`, and keep them tidy:
  `go mod tidy` leaves no diff, and CI runs `go mod verify`.
- **GO-3** (should not) Commit a `vendor/` folder, unless the build must run
  without the network.
- **GO-4** (should) Put each command in `cmd/<name>/main.go`, and code that
  other modules must not import in `internal/`. Never make a `util` or
  `common` package.

### Checks

- **GO-5** (must) Format every file with gofmt, and group the imports with
  goimports: `gofmt -l .` prints nothing.
- **GO-6** (must) Lint with `go vet` and golangci-lint, configured in
  `.golangci.yml` with the linters named, and silence a finding only with
  `//nolint:<linter> // <reason>` (QC-9).
- **GO-7** (must) Test with `go test -race ./...`, with coverage from
  `-coverprofile` (TT-8), in `_test.go` files next to the code.
- **GO-8** (must) Run govulncheck in CI, and fix what it reports (DP-8).

### Code

- **GO-9** (must) Return errors instead of panicking for expected failures,
  wrap them with `fmt.Errorf("…: %w", err)` (EH-3), and compare them with
  `errors.Is` and `errors.As`.
- **GO-10** (must not) Ignore a returned error with `_`, unless a comment
  says why (EH-4).
- **GO-11** (must) Pass a `context.Context` as the first parameter of every
  function that does I/O or can be cancelled.

## Adopt it

- Install the Go extension in VS Code, and run gofmt on save.
- Let Renovate update the Go modules and the toolchain, as the
  [dependencies](./dependencies.md) standard says.
- Run each check as its own CI step (CI-4), and list the commands in the
  README (RB-1).
- Agents follow the same steps as people, with the `bootstrap-go-project`
  skill.

| Command               | Use                                            |
| --------------------- | ---------------------------------------------- |
| `go mod tidy`         | Add the missing modules and remove unused ones |
| `gofmt -l .`          | List the files that are not formatted          |
| `golangci-lint run`   | Run the linters                                |
| `go test -race ./...` | Run the tests with the race detector           |
| `govulncheck ./...`   | Report the reachable vulnerabilities           |

## Examples

`go.mod`:

```text
module github.com/famiglio/example

go 1.25.0

// Minimum toolchain for Go's toolchain switcher; pin the exact local and CI version outside go.mod.
toolchain go1.27.4
```

`.golangci.yml`:

```yaml
version: '2'
linters:
  default: standard
  enable:
    - errorlint
    - gosec
    - revive
formatters:
  enable:
    - gofmt
    - goimports
```

```go
data, err := os.ReadFile(path)
if err != nil {
	return fmt.Errorf("read the config %s: %w", path, err)
}
```

Breaks the standard: `data, _ := os.ReadFile(path)` (GO-10),
`return errors.New("read failed: " + err.Error())`, which loses the cause
(GO-9), and a `pkg/utils` package (GO-4).

## Exceptions

Go tests sit next to the code, as the `go` tool requires, so TT-7 does not
apply to them.

## Related

- [Error handling](./error-handling.md): causes, and errors that are not
  ignored.
- [Testing](./testing.md): what the tests check.
- [Dependencies](./dependencies.md): updates and the vulnerability audit.
- [Quality checks](./quality-checks.md): the hooks and CI.
