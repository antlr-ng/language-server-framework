# 0001 — Agent instructions live in the repository

- **Status:** Accepted
- **Date:** 2026-12-25

## Context

AI coding agents work in this repository. Without repository-level instructions, every agent invents its own rules for
commits, file edits, framework boundaries, protocol changes and quality gates, and those rules contradict each other.
Editor- or vendor-specific configuration alone would also tie the rules to one tool.

This repository is the framework part of a two-repository split: `antlr-ng/language-server` hosts the `.g4` language
server and this repository hosts the reusable framework. The extension repository `vscode-antlr4` already follows a
layered instruction structure; this repository adopts the same structure and adds the framework boundary rules.

## Decision

Keep the rules in the repository, in tools-neutral and tool-specific layers:

- `AGENTS.md` — machine and process rules that bind every agent (scope, file editing, permissions, framework boundary,
  host neutrality, quality gates, commits).
- `.github/copilot-instructions.md` — architecture, coding conventions, package boundaries, testing and commands; the
  reference for the project's conventions, linked from `AGENTS.md`.
- `.github/agents/*.agent.md` and `.github/skills/*/SKILL.md` — narrower roles and repeatable workflows (review, test
  authoring, "fix all").
- `.vscode/settings.json` — auto-approval for the read-only and gate commands, so routine checks do not interrupt.
- `doc/adr/` — the reasoning behind the rules (this folder).

## Consequences

- Conventions are reviewable and versioned like code, and a new agent picks them up without being told.
- The documents must be updated with the code: when a command, a folder layout, a package boundary or a gate changes,
  the affected document changes in the same change.
- Rules are addressed to humans as well; contributors get the same conventions as the agents.
- Framework boundary rules keep `.g4`-specific code out of the framework from the first commit.

## Alternatives

- **Only vendor-specific configuration (for example a single `copilot-instructions.md`).** Other agents and tools would
  miss the rules, and nothing would be reusable across editors.
- **Implicit conventions ("look at the code").** Ambiguous for process rules like framework boundaries, protocol
  changes, commit approval or file deletion, which are exactly where agents go wrong.
