# Release notes

## 1.1.0

Feature release of `@antlr-ng/language-server-framework` with config-driven syntax helpers and an editor-free LSP
test harness.

- Config-driven syntax features: `SemanticTokensProvider`, `DocumentSymbolProvider` (outline) and
  `FoldingRangeProvider`, configured through `ILanguageFeatureConfig`, plus `ParseTreeUtilities`.
- Consumer-implemented completion and navigation interfaces: `ICompletionProvider`, `IDefinitionProvider`,
  `IReferenceProvider` and `IHoverProvider`. The framework has no antlr4-c3 dependency; consumers supply their own
  implementation.
- `LspTestHarness` in the Node entry point for editor-free LSP tests over in-process streams.
- `antlr4ng` runtime dependency for parse tree utilities and feature providers.
- Getting Started documentation for config-driven features, provider interfaces and LSP testing.

## 1.0.0

Initial release of `@antlr-ng/language-server-framework`, the generic framework for antlr-ng based language servers.

- Generic DTOs for positions, ranges, diagnostics, documents, file events and analysis state.
- `DocumentStore` for open documents and incremental content changes, and `TextUtilities` for position/offset
  conversion.
- `AnalysisScheduler` for debounced, cancellable document analyses with a per-document result cache.
- Node.js platform services: `NodePlatformService` and `NodeFileSystem` with in-memory file overrides.
- Official LSP protocol types and utilities re-exported from `vscode-languageserver-protocol`.
- Official `vscode-languageserver` connection wiring: `@antlr-ng/language-server-framework/node` re-exports the Node API
  (`createConnection`, protocol types and helpers) and `@antlr-ng/language-server-framework/browser` re-exports the
  browser API.
- Node.js 24 or newer required.
