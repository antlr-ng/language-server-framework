---
name: fix-all
description: >-
  Use when: the user says "fix all errors", "make everything green", "run all
  checks", "fix everything", or "green build". Runs the project pipeline —
  type check, lint, unit tests, protocol tests — fixing errors at each stage
  before moving to the next.
---

# Fix All — Project Pipeline

Run the stages in order. Do not move on until the current stage is clean. Fix the cause; do not hide problems behind
suppressions, disabled rules, skipped tests or relaxed compiler options.

Read `package.json` first and use the scripts that exist; if a stage has no script, say so and skip it with that
explanation instead of inventing tooling.

## Stage 1: Lint, type check and build (`npm run check`)

- `npm run check` runs ESLint, the native TypeScript 7 type check (`npm run tsc:native -- -b`, without emitting files)
  and the Vite library build (`npm run bundle`, transpiling `src/index.ts` into `out/index.mjs`). Collect all errors and
  fix them.
- Common causes: missing `.js` extension in relative imports, missing `import type` for type-only imports, nullable
  values used without a check, unused imports or variables, unsafe casts, non-serializable API DTOs, wrong 0-based
  position conversions, and Node.js built-ins leaking into core modules that must work in a browser worker.
- Do not "fix" errors by widening types to `any`, weakening strict options (`strict`, `noImplicitOverride`), or adding
  `@ts-ignore`/`@ts-expect-error`. If a suppression seems necessary, stop and ask the user.
- Re-run until the build succeeds.

## Stage 2: Lint (`npm run lint`)

- `npm run lint` runs the flat ESLint config over `src/**/*.ts` and `tests/**/*.ts`. The config uses
  `strictTypeChecked` and `stylisticTypeChecked`: 120 columns, 4-space indentation, double quotes, semicolons, braces on
  every block, member ordering, explicit accessibility, JSDoc rules, no `any`, no unnecessary conditions, no unsafe
  enum comparisons/assignments, no unsafe class-instance assertions and no floating promises. Prefer `instanceof` and
  type guards over casts. Fix findings in the code; do not add rules to an ignore list and do not add `eslint-disable`
  comments.
- `npx eslint --fix <changed files>` is safe for formatting-only issues, but review the result and re-run until clean.
- Test code follows the same rules as source code.

## Stage 3: Unit tests (`npm run test`)

- Runs Vitest (`vitest.config.ts`, node environment, `isolate: false`, pool threads) over `tests/**/*.spec.ts`;
  `npm run test` runs `vitest run --no-watch --no-coverage`.
- Fix failures one at a time. If a test fails because of an unintended behavior change, fix the implementation. Only
  update an expectation when the new behavior is explicitly intended and correct, and explain why.
- Specs import the test API from `vitest` (`describe`/`it`/`expect`/`beforeAll`) like the existing specs.
- Do not rely on module or static state from another spec when `isolate: false`; reset it and keep tests
  order-independent. Tests that generate files must clean up their output folder.
- Use `it.only` inside the affected spec while debugging, then remove it.
- Re-run until all tests pass and nothing is skipped without a documented reason.
- If the suite still has unrelated pre-existing failures, report them separately instead of changing them.

## Stage 4: Protocol and integration tests

- Protocol tests use the Vitest suite in `tests/` (editor-free, with in-memory LSP connections or Node streams and fake
  timers). If an additional script is added later (for example a browser-worker bundle test), run it as configured and
  fix failures in the framework, adapter or test.
- Do not start external clients, install packages or publish anything as part of this skill unless the user asks.

## Final report

Report:
- What was broken per stage and what you changed.
- Any files that needed non-obvious changes, with the reason.
- Anything you could not fix, and why.
