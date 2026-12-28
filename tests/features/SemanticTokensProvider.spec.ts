/*
 * Copyright (c) Mike Lischke. All rights reserved.
 * Licensed under the MIT License. See the LICENSE file in the project root for license information.
 */

import { describe, expect, it } from "vitest";

import { SemanticTokensProvider } from "../../src/index.js";
import { TestRuleContext } from "./TestRuleContext.js";

describe("SemanticTokensProvider", () => {
    const provider = new SemanticTokensProvider({
        semanticTokens: [
            { tokenType: 1, semanticType: "keyword", modifiers: ["declaration"] },
            { tokenType: 2, semanticType: "variable" },
            { tokenType: 3, semanticType: "keyword", modifiers: ["declaration", "readonly"] },
        ],
    });

    it("Builds a deduplicated legend from the configured rules", () => {
        expect(provider.legend).toEqual({
            tokenTypes: ["keyword", "variable"],
            tokenModifiers: ["declaration", "readonly"],
        });
    });

    it("Encodes tokens with delta positions and modifier masks", () => {
        const tokens = [
            TestRuleContext.token(1, "fn", 1, 0),
            TestRuleContext.token(9, "ignored", 1, 3),
            TestRuleContext.token(2, "name", 1, 5),
            TestRuleContext.token(3, "value", 3, 2),
        ];

        expect(provider.getTokens(tokens)).toEqual({
            data: [
                0, 0, 2, 0, 1,
                0, 5, 4, 1, 0,
                2, 2, 5, 0, 3,
            ],
        });
    });

    it("Splits multiline tokens into one semantic token per line", () => {
        const tokens = [TestRuleContext.token(1, "start\nend", 1, 0)];

        expect(provider.getTokens(tokens)).toEqual({
            data: [
                0, 0, 5, 0, 1,
                1, 0, 3, 0, 1,
            ],
        });
    });

    it("Filters and clips tokens to a requested range", () => {
        const tokens = [
            TestRuleContext.token(1, "first", 1, 0),
            TestRuleContext.token(2, "abcdef", 2, 1),
            TestRuleContext.token(1, "last", 3, 0),
        ];

        expect(provider.getTokens(tokens, {
            start: { line: 1, character: 2 },
            end: { line: 1, character: 4 },
        })).toEqual({
            data: [1, 2, 2, 1, 0],
        });
    });

    it("Skips special tokens and unmapped or empty tokens", () => {
        const tokens = [
            TestRuleContext.token(-1, "<EOF>", 1, 0),
            TestRuleContext.token(1, "", 1, 0),
            TestRuleContext.token(4, "text", 1, 0),
        ];

        expect(provider.getTokens(tokens)).toEqual({ data: [] });
    });
});
