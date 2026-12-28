/*
 * Copyright (c) Mike Lischke. All rights reserved.
 * Licensed under the MIT License. See the LICENSE file in the project root for license information.
 */

import { describe, expect, it } from "vitest";

import { FoldingRangeKind, FoldingRangeProvider } from "../../src/index.js";
import { TestRuleContext } from "./TestRuleContext.js";

describe("FoldingRangeProvider", () => {
    const ruleNames = ["document", "block", "singleLine"];

    it("Creates sorted folding ranges for multiline rule contexts", () => {
        const innerStart = TestRuleContext.token(1, "{", 3, 0);
        const innerStop = TestRuleContext.token(2, "}", 4, 0);
        const inner = new TestRuleContext(1, innerStart, innerStop);

        const blockStart = TestRuleContext.token(1, "{", 1, 0);
        const blockStop = TestRuleContext.token(2, "}", 5, 0);
        const block = new TestRuleContext(1, blockStart, blockStop);
        block.addChild(inner);

        const singleToken = TestRuleContext.token(3, "x", 6, 0);
        const singleLine = new TestRuleContext(2, singleToken, singleToken);
        block.addChild(singleLine);

        const documentStart = TestRuleContext.token(0, "<start>", 1, 0);
        const documentStop = TestRuleContext.token(0, "<end>", 6, 1);
        const document = new TestRuleContext(0, documentStart, documentStop);
        document.addChild(block);

        const provider = new FoldingRangeProvider({
            folding: [
                { ruleName: "block", kind: FoldingRangeKind.Region },
                { ruleName: "singleLine" },
            ],
        });

        expect(provider.getFoldingRanges(document, ruleNames)).toEqual([
            { startLine: 0, endLine: 4, kind: FoldingRangeKind.Region },
            { startLine: 2, endLine: 3, kind: FoldingRangeKind.Region },
        ]);
    });

    it("Ignores one-line contexts and unconfigured rules", () => {
        const token = TestRuleContext.token(1, "{ }", 1, 0);
        const context = new TestRuleContext(1, token, token);
        const document = new TestRuleContext(0, token, token);
        document.addChild(context);

        const provider = new FoldingRangeProvider({
            folding: [{ ruleName: "block" }],
        });

        expect(provider.getFoldingRanges(document, ruleNames)).toEqual([]);
    });
});
