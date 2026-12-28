/*
 * Copyright (c) Mike Lischke. All rights reserved.
 * Licensed under the MIT License. See the LICENSE file in the project root for license information.
 */

/**
 * Entry point of the antlr-ng language server framework.
 *
 * Exposes the host-neutral language-server infrastructure: generic DTOs, the official LSP protocol types and
 * utilities, the document store, text utilities and the analysis scheduler. Node.js specific implementations (LSP
 * connection, file system and platform service) live in the `node` entry point; browser connection wiring lives in
 * the `browser` entry point.
 */

export { AnalysisScheduler } from "./analysis/AnalysisScheduler.js";
export type {
    AnalysisResultListener, AnalysisRunner, IAnalysisEntry, IAnalysisJob, IAnalysisOutcome
} from "./analysis/AnalysisScheduler.js";
export * from "./api/lspTypes.js";
export * from "./api/types.js";
export { DocumentSymbolProvider } from "./features/DocumentSymbolProvider.js";
export { FoldingRangeProvider } from "./features/FoldingRangeProvider.js";
export { ParseTreeUtilities } from "./features/ParseTreeUtilities.js";
export { SemanticTokensProvider } from "./features/SemanticTokensProvider.js";
export { DocumentStore } from "./workspace/DocumentStore.js";
export { TextUtilities } from "./workspace/TextUtilities.js";
