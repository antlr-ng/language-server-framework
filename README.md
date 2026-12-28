[![GitHub Workflow Status (with event)](https://img.shields.io/github/actions/workflow/status/antlr-ng/language-server-framework/nodejs.yml?branch=main&style=for-the-badge&color=green&logo=github)](https://github.com/antlr-ng/language-server-framework/actions/workflows/nodejs.yml)
![License](https://img.shields.io/github/license/antlr-ng/language-server-framework?style=for-the-badge&color=lightgreen)
[![Weekly Downloads](https://img.shields.io/npm/dw/@antlr-ng/language-server-framework?style=for-the-badge&color=blue)](https://www.npmjs.com/package/@antlr-ng/language-server-framework)
[![npm version](https://img.shields.io/npm/v/@antlr-ng/language-server-framework?style=for-the-badge&color=yellow)](https://www.npmjs.com/package/@antlr-ng/language-server-framework)

<p align="center">
<img src="doc/antlr-ng-logo.png" title="ANTLR Next Generation" alt="antlr-ng the parser generator" height="200"/><br/>
<label style="font-size: 90%">Part of the Next Generation ANTLR Project</label>
</p>
<hr />

# language-server-framework

A framework for building language servers for languages parsed with antlr-ng. It provides generic language-server
infrastructure and uses the official [`vscode-languageserver`](https://www.npmjs.com/package/vscode-languageserver)
packages for LSP types and transport.

The `.g4` grammar language server in [antlr-ng/language-server](https://github.com/antlr-ng/language-server) is the
first consumer.

## Status

The current release is `1.0.0`. The package is published as `@antlr-ng/language-server-framework`.

## Features

- Generic DTOs for positions, ranges, diagnostics, documents, file events and analysis state.
- `DocumentStore` for open documents and incremental content changes, and `TextUtilities` for position/offset
  conversion.
- `AnalysisScheduler` for debounced, cancellable document analyses with a per-document result cache.
- Config-driven syntax features: `SemanticTokensProvider`, `DocumentSymbolProvider` (outline) and
  `FoldingRangeProvider`, configured through `ILanguageFeatureConfig`.
- Consumer-implemented completion and navigation interfaces: `ICompletionProvider`, `IDefinitionProvider`,
  `IReferenceProvider` and `IHoverProvider` (no antlr4-c3 dependency).
- Node.js platform services: `NodePlatformService` and `NodeFileSystem` with in-memory file overrides.
- Official LSP protocol types and utilities re-exported from `vscode-languageserver-protocol`.
- Official `vscode-languageserver` connection wiring: `@antlr-ng/language-server-framework/node` re-exports the Node API
  (`createConnection`, protocol types and helpers) and `@antlr-ng/language-server-framework/browser` re-exports the
  browser API.
- `LspTestHarness` in the Node entry point for editor-free LSP tests over in-process streams.

Planned for later releases: diagnostics publishing/pull plumbing and additional language feature helpers.

## Documentation

| Document | Contents |
|---|---|
| [Getting Started](doc/getting-started.md) | Build a server, configure syntax features and test without an editor |
| [Release notes](release-notes.md) | Versioned release notes |
| [ADRs](doc/adr/README.md) | Architecture decision records |

## Requirements

- Node.js 24 or newer.
