/*
 * Copyright (c) Mike Lischke. All rights reserved.
 * Licensed under the MIT License. See the LICENSE file in the project root for license information.
 */

import { describe, expect, it } from "vitest";

import { DocumentSymbolProvider, SymbolKind } from "../../src/index.js";
import { TestRuleContext } from "./TestRuleContext.js";

describe("DocumentSymbolProvider", () => {
    const ruleNames = ["document", "functionDecl", "identifier"];

    it("Builds nested symbols with ranges, selection ranges and details", () => {
        const functionStart = TestRuleContext.token(1, "fn", 1, 0);
        const nameToken = TestRuleContext.token(3, "run", 1, 3);
        const detailToken = TestRuleContext.token(4, "void", 1, 7);
        const functionStop = TestRuleContext.token(2, "}", 3, 0);
        const functionContext = new TestRuleContext(1, functionStart, functionStop);
        functionContext.addTokenNode(functionStart);
        functionContext.addTokenNode(nameToken);
        functionContext.addTokenNode(detailToken);

        const identifierContext = new TestRuleContext(2, nameToken, nameToken);
        functionContext.addChild(identifierContext);

        const documentStart = TestRuleContext.token(1, "fn", 1, 0);
        const documentStop = TestRuleContext.token(2, "}", 3, 0);
        const document = new TestRuleContext(0, documentStart, documentStop);
        document.addChild(functionContext);

        const provider = new DocumentSymbolProvider({
            outline: [
                {
                    ruleName: "functionDecl",
                    kind: SymbolKind.Function,
                    nameTokenType: 3,
                    detailTokenType: 4,
                },
                { ruleName: "identifier", kind: SymbolKind.Variable },
            ],
        });

        expect(provider.getDocumentSymbols(document, ruleNames)).toEqual([{
            name: "run",
            kind: SymbolKind.Function,
            detail: "void",
            range: {
                start: { line: 0, character: 0 },
                end: { line: 2, character: 1 },
            },
            selectionRange: {
                start: { line: 0, character: 3 },
                end: { line: 0, character: 6 },
            },
            children: [{
                name: "run",
                kind: SymbolKind.Variable,
                range: {
                    start: { line: 0, character: 3 },
                    end: { line: 0, character: 6 },
                },
                selectionRange: {
                    start: { line: 0, character: 3 },
                    end: { line: 0, character: 6 },
                },
            }],
        }]);
    });

    it("Uses the first token as the default symbol name", () => {
        const nameToken = TestRuleContext.token(3, "value", 1, 4);
        const context = new TestRuleContext(2, nameToken, nameToken);
        const document = new TestRuleContext(0, nameToken, nameToken);
        document.addChild(context);

        const provider = new DocumentSymbolProvider({
            outline: [{ ruleName: "identifier", kind: SymbolKind.Variable }],
        });

        const symbols = provider.getDocumentSymbols(document, ruleNames);

        expect(symbols).toHaveLength(1);
        expect(symbols[0].name).toBe("value");
        expect(symbols[0].selectionRange).toEqual({
            start: { line: 0, character: 4 },
            end: { line: 0, character: 9 },
        });
    });

    it("Ignores rule contexts without a configured symbol rule", () => {
        const start = TestRuleContext.token(1, "fn", 1, 0);
        const stop = TestRuleContext.token(2, "}", 1, 2);
        const document = new TestRuleContext(0, start, stop);

        const provider = new DocumentSymbolProvider({});

        expect(provider.getDocumentSymbols(document, ruleNames)).toEqual([]);
    });
});
