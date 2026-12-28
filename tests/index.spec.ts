/*
 * Copyright (c) Mike Lischke. All rights reserved.
 * Licensed under the MIT License. See the LICENSE file in the project root for license information.
 */

import { describe, expect, it } from "vitest";

import * as entry from "../src/index.js";
import * as nodeEntry from "../src/node.js";

describe("language-server-framework entry points", () => {
    it("Exposes the host-neutral core and the official LSP protocol types", () => {
        expect(entry.AnalysisScheduler).toBeTypeOf("function");
        expect(entry.DocumentStore).toBeTypeOf("function");
        expect(entry.DocumentSymbolProvider).toBeTypeOf("function");
        expect(entry.FoldingRangeProvider).toBeTypeOf("function");
        expect(entry.ParseTreeUtilities).toBeTypeOf("function");
        expect(entry.SemanticTokensProvider).toBeTypeOf("function");
        expect(entry.TextUtilities).toBeTypeOf("function");
        expect(entry.Emitter).toBeTypeOf("function");
        expect(entry.CancellationTokenSource).toBeTypeOf("function");
        expect(entry.ResponseError).toBeTypeOf("function");
        expect(entry.SymbolKind.Function).toBe(12);
        expect(entry.DiagnosticSeverity.Warning).toBe(2);
    });

    it("Exposes the Node.js transport and platform services", () => {
        expect(nodeEntry.createConnection).toBeTypeOf("function");
        expect(nodeEntry.StreamMessageReader).toBeTypeOf("function");
        expect(nodeEntry.LspTestHarness).toBeTypeOf("function");
        expect(nodeEntry.NodeFileSystem).toBeTypeOf("function");
        expect(nodeEntry.NodePlatformService).toBeTypeOf("function");
    });
});
