/*
 * Copyright (c) Mike Lischke. All rights reserved.
 * Licensed under the MIT License. See the LICENSE file in the project root for license information.
 */

import { ParserRuleContext } from "antlr4ng";
import type { DocumentSymbol } from "vscode-languageserver-protocol";

import type { ILanguageFeatureConfig, IOutlineRule } from "../api/types.js";
import { ParseTreeUtilities } from "./ParseTreeUtilities.js";

/** Builds an LSP document symbol outline from configured parser rules. */
export class DocumentSymbolProvider {
    private readonly rules = new Map<string, IOutlineRule>();

    public constructor(config: ILanguageFeatureConfig) {
        for (const rule of config.outline ?? []) {
            this.rules.set(rule.ruleName, rule);
        }
    }

    /**
     * @param tree The parse tree root.
     * @param ruleNames The parser rule names indexed by rule index, e.g. `parser.ruleNames`.
     *
     * @returns The document symbols in source order.
     */
    public getDocumentSymbols(tree: ParserRuleContext, ruleNames: readonly string[]): DocumentSymbol[] {
        return this.collect(tree, ruleNames);
    }

    private collect(context: ParserRuleContext, ruleNames: readonly string[]): DocumentSymbol[] {
        const ruleIndex = context.ruleIndex;
        const rule = ruleIndex >= 0 && ruleIndex < ruleNames.length
            ? this.rules.get(ruleNames[ruleIndex])
            : undefined;
        if (rule) {
            const symbol = this.createSymbol(context, rule, ruleNames);
            if (symbol) {
                return [symbol];
            }
        }

        const result: DocumentSymbol[] = [];
        for (const child of context.children) {
            if (child instanceof ParserRuleContext) {
                result.push(...this.collect(child, ruleNames));
            }
        }

        return result;
    }

    private createSymbol(context: ParserRuleContext, rule: IOutlineRule,
        ruleNames: readonly string[]): DocumentSymbol | undefined {
        const range = ParseTreeUtilities.contextRange(context);
        if (!range) {
            return undefined;
        }

        const nameToken = rule.nameTokenType === undefined
            ? ParseTreeUtilities.findToken(context)
            : ParseTreeUtilities.findToken(context, rule.nameTokenType);
        const name = nameToken?.text?.trim() ?? "";
        const selectionRange = nameToken ? ParseTreeUtilities.tokenRange(nameToken) : range;
        const symbol: DocumentSymbol = {
            name: name.length > 0 ? name : rule.ruleName,
            kind: rule.kind,
            range,
            selectionRange,
        };

        if (rule.detailTokenType !== undefined) {
            const detailToken = ParseTreeUtilities.findToken(context, rule.detailTokenType);
            if (detailToken?.text !== undefined) {
                symbol.detail = detailToken.text;
            }
        }

        const children: DocumentSymbol[] = [];
        for (const child of context.children) {
            if (child instanceof ParserRuleContext) {
                children.push(...this.collect(child, ruleNames));
            }
        }
        if (children.length > 0) {
            symbol.children = children;
        }

        return symbol;
    }
}
