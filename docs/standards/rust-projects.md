---
id: rust-projects
title: Rust projects
summary: Every Rust project pins its toolchain, commits Cargo.lock, is formatted with rustfmt and linted with Clippy without warnings, and keeps unwrap and unsafe out of library code.
prefix: RS
labels: [rust, code, tooling]
skills: [bootstrap-rust-project]
status: draft
---

# Rust projects

## Decision

Every Famiglio Rust project pins its toolchain in `rust-toolchain.toml`, with
rustfmt and Clippy, and commits `Cargo.lock`. rustfmt formats the code,
Clippy lints it with warnings as errors, `cargo test` runs the tests, and
[cargo-deny](https://embarkstudios.github.io/cargo-deny/) checks the
advisories, licenses and sources of the dependencies, in CI on every pull
request. Libraries return `Result` instead of panicking, and `unsafe` code
says why it is sound.

## Why

A pinned toolchain makes every computer and CI build with the same compiler
and the same lints, so a new Rust release does not break CI overnight.
`Cargo.lock` makes every build use the same versions, for libraries too.
Clippy finds bugs and slow code that the compiler accepts, but only when its
warnings fail the build. A panic in a library takes down the program that
uses it, while a `Result` lets the caller decide. An `unsafe` block without a
reason is a promise that nobody can check.

## Requirements

### Project

- **RS-1** (must) Pin the toolchain in `rust-toolchain.toml`, with the
  `rustfmt` and `clippy` components, and set `rust-version` in `Cargo.toml`
  to the oldest version that the code supports (RB-4).
- **RS-2** (must) Commit `Cargo.lock`, also for a library, and build in CI
  with `--locked` (DP-2).
- **RS-3** (should) Use a Cargo workspace for several crates, with the shared
  versions in `[workspace.dependencies]` and the lints in
  `[workspace.lints]`.

### Checks

- **RS-4** (must) Format with rustfmt: `cargo fmt --check` passes.
- **RS-5** (must) Lint with
  `cargo clippy --all-targets --all-features -- -D warnings`, configure the
  lints in the `[lints]` table of `Cargo.toml`, and allow a lint only with
  `#[expect(clippy::<lint>, reason = "…")]` (QC-9).
- **RS-6** (must) Test with `cargo test --locked`: unit tests in a
  `#[cfg(test)]` module of the file they test, and integration tests in
  `tests/`.
- **RS-7** (must) Check the dependencies with `cargo deny check` in CI:
  advisories, licenses and sources (DP-8).

### Code

- **RS-8** (must not) Call `unwrap()` or `expect()` on a fallible value in
  library code. Return a `Result`, and propagate it with `?`.
- **RS-9** (must) Keep the source of an error: `thiserror` for the errors of
  a library, and `anyhow` with `.context()` in an application (EH-3).
- **RS-10** (must) Write `unsafe` only with a `// SAFETY:` comment that says
  why the code is sound, and set `#![forbid(unsafe_code)]` in crates that
  need none.

## Adopt it

- Install `rust-lang.rust-analyzer` in VS Code, with Clippy as the check
  command.
- Let Renovate update the crates and the toolchain, as the
  [dependencies](./dependencies.md) standard says.
- Publish crates from CI with trusted publishing, following the first-release
  exception for crates.io in the [releases](./releases.md) standard (RL-11).
- Agents follow the same steps as people, with the `bootstrap-rust-project`
  skill.

| Command                                                    | Use                    |
| ---------------------------------------------------------- | ---------------------- |
| `cargo fmt --check`                                        | Check the formatting   |
| `cargo clippy --all-targets --all-features -- -D warnings` | Run all-feature lints  |
| `cargo test --locked`                                      | Run the tests          |
| `cargo deny check`                                         | Check the dependencies |

## Examples

`rust-toolchain.toml`:

```toml
[toolchain]
channel = '1.92.0'
components = ['rustfmt', 'clippy']
```

`Cargo.toml`:

```toml
[package]
name = 'example'
version = '0.1.0'
edition = '2024'
rust-version = '1.85'

[lints.rust]
unsafe_code = 'forbid'

[lints.clippy]
pedantic = { level = 'warn', priority = -1 }
unwrap_used = 'deny'
```

```rust
pub fn read_config(path: &Path) -> Result<Config, ConfigError> {
    let text = fs::read_to_string(path).map_err(ConfigError::Read)?;
    toml::from_str(&text).map_err(ConfigError::Parse)
}
```

Breaks the standard: `fs::read_to_string(path).unwrap()` in a library
(RS-8), `#[allow(clippy::all)]` (RS-5), and an `unsafe` block without a
`SAFETY` comment (RS-10).

## Exceptions

- Tests and examples may call `unwrap()` and `expect()` (RS-8).
- Unit tests sit in the file they test, as Rust expects, so TT-7 does not
  apply to them.

## Related

- [Error handling](./error-handling.md): errors with their source.
- [Testing](./testing.md): what the tests check.
- [Dependencies](./dependencies.md): updates and the audit.
- [Releases](./releases.md): versions and publishing.
