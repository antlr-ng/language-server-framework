/*
 * Copyright (c) Mike Lischke. All rights reserved.
 * Licensed under the MIT License. See the LICENSE file in the project root for license information.
 */

import { ParserRuleContext } from "antlr4ng";
import type { FoldingRange } from "vscode-languageserver-protocol";

import type { IFoldingRule, ILanguageFeatureConfig } from "../api/types.js";
import { ParseTreeUtilities } from "./ParseTreeUtilities.js";

/** Builds LSP folding ranges from configured parser rules. */
export class FoldingRangeProvider {
    private readonly rules = new Map<string, IFoldingRule>();

    public constructor(config: ILanguageFeatureConfig) {
        for (const rule of config.folding ?? []) {
            this.rules.set(rule.ruleName, rule);
        }
    }

    /**
     * @param tree The parse tree root.
     * @param ruleNames The parser rule names indexed by rule index, e.g. `parser.ruleNames`.
     *
     * @returns The folding ranges sorted by start line.
     */
    public getFoldingRanges(tree: ParserRuleContext, ruleNames: readonly string[]): FoldingRange[] {
        const ranges = new Map<string, FoldingRange>();
        this.visit(tree, ruleNames, ranges);

        return [...ranges.values()].sort((lhs, rhs) => {
            return lhs.startLine - rhs.startLine || rhs.endLine - lhs.endLine;
        });
    }

    private visit(context: ParserRuleContext, ruleNames: readonly string[],
        ranges: Map<string, FoldingRange>): void {
        const ruleIndex = context.ruleIndex;
        if (ruleIndex >= 0 && ruleIndex < ruleNames.length) {
            const rule = this.rules.get(ruleNames[ruleIndex]);
            if (rule) {
                const range = ParseTreeUtilities.contextRange(context);
                if (range && range.end.line > range.start.line) {
                    const folding: FoldingRange = {
                        startLine: range.start.line,
                        endLine: range.end.line,
                    };
                    if (rule.kind !== undefined) {
                        folding.kind = rule.kind;
                    }

                    const key = `${folding.startLine}:${folding.endLine}`;
                    ranges.set(key, folding);
                }
            }
        }

        for (const child of context.children) {
            if (child instanceof ParserRuleContext) {
                this.visit(child, ruleNames, ranges);
            }
        }
    }
}
