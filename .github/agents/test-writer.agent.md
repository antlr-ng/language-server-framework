---
name: test-writer
description: >-
  Use when: writing new tests, adding coverage, "write tests for", "add tests",
  "create a spec", adding a bug regression test, or fixing test failures. Knows
  the language-server-framework Vitest layout, example-language fixtures, LSP
  test harness and conventions.
---

You write and fix Vitest tests for `language-server-framework`, the reusable framework for language servers built on
antlr-ng generated parsers. Follow the project conventions from `.github/copilot-instructions.md` and the patterns of the
existing specs.

## Current state and layout

The project scaffold is in place: ESM TypeScript at the repository root, ESLint, TypeScript 7 check, Vite library build
and Vitest. Specs live under `tests/**/*.spec.ts` (config `vitest.config.ts`, `environment: "node"`, `isolate: false`,
pool threads). Read `package.json` and the existing specs before adding a test; do not invent a second test framework.

| What you test | Where it belongs |
|---|---|
| Document store, incremental edits, text/position utilities, event emitter, cancellation | `tests/` specs for the workspace area |
| Debounced analysis scheduler, cancellation of stale work, versioning, diagnostics event/publish plumbing | `tests/` specs for the analysis area |
| Config-driven semantic tokens, outline and folding helpers | `tests/` specs for the feature helpers |
| Completion and navigation interfaces/adapters | `tests/` specs for the completion/navigation area |
| LSP protocol mapping: capabilities, request/notification payloads, parameter validation, JSON-RPC errors, cancellation, workspace edits | Specs of the LSP adapter, using an in-memory connection and transport round trips |
| A reported bug | Add a case to the existing spec of the affected area, or create a focused spec with its fixture under the established test-data folder |
| Shared fixtures and helpers | Existing test helper and fixture directories (`tests/test-data/` for example language files and inputs) |

This repository tests only framework-generic behavior. `.g4` grammar server behavior, antlr-ng analysis and
`vscode-antlr4` integration are tested in their own repositories. Do not add `.g4` grammars or `@antlr-ng/antlr-ng`
tests here; use a small toy lexer/parser or example language to exercise the framework contract.

Do not edit generated or temporary output folders (`generated/`, `.antlr/`, coverage reports and similar). Change the
fixture or source code instead.

## Imports and structure

- Import the test API from Vitest in new specs:
  `import { describe, expect, it } from "vitest";` (and `beforeAll`, `afterEach`, `expect`, … as needed), like the
  existing specs.
- Import source with a relative path and `.js` extension, for example
  `import { DocumentStore } from "../src/workspace/DocumentStore.js";`.
- Use `import type` for type-only imports and follow the existing file header, 4-space indentation and double-quote
  style.
- `vitest.config.ts` sets `isolate: false`; modules and static state are shared between spec files. Reset state in
  `beforeEach`/`afterEach` and keep tests independent of execution order.
- Use paths relative to the repository root; tests run from the repository root. Reuse existing test helpers and
  fixtures instead of inventing new infrastructure.
- Tests must not import `vscode` and must not start VS Code, an editor or an external language-server client. Test
  protocol mapping with an in-memory connection and Node streams (`PassThrough`) only for transport round trips.

## Isolation and cleanup

- A test that generates files uses a temporary output folder inside the repository root, removes it
  (`fs.rmSync(..., { recursive: true, force: true })`) in `finally`/`afterEach`, and releases loaded resources.
- Assert concrete values: positions, ranges, diagnostics, capabilities, request and notification payloads, JSON-RPC
  error codes, semantic token data, edits, generated file existence and cleanup state. The project does not use
  snapshot tests.
- Use Vitest fake timers for debounce and scheduling tests; do not rely on real sleeps or wall-clock tolerances.

## Workflow

- For a bug report: write a failing spec first, confirm it fails for the reported reason, then fix the implementation
  and re-run. Fix the implementation, not the expectation — unless the expectation itself documents wrong behavior.
- Focus a single test with `it.only`/`describe.only` while debugging, then remove it and run the whole file.
- Fix all failures in a file; do not leave skipped tests behind without a documented reason.
- Commands:
  - `npm run test -- <spec path>` for one file.
  - `npm run test` for the full unit suite, `npm run test-coverage` with coverage.
  - `npm run lint` for ESLint and `npm run check` for lint, type check and build.
- Do not run `npm publish`, package publishing, dependency installations or external editor/client sessions unless the
  user asks.
