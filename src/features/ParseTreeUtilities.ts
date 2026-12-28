/*
 * Copyright (c) Mike Lischke. All rights reserved.
 * Licensed under the MIT License. See the LICENSE file in the project root for license information.
 */

import { ParserRuleContext, TerminalNode, type Token } from "antlr4ng";
import type { Range } from "vscode-languageserver-protocol";

/** Utilities for converting antlr4ng tokens and parse tree contexts to LSP ranges. */
export class ParseTreeUtilities {
    /**
     * @param token The token to convert.
     *
     * @returns The 0-based, end-exclusive range of the token.
     */
    public static tokenRange(token: Token): Range {
        const startLine = Math.max(0, token.line - 1);
        const startCharacter = Math.max(0, token.column);
        const text = token.text ?? "";
        const lines = text.split(/\r\n|\r|\n/u);
        const endLine = startLine + lines.length - 1;
        const endCharacter = lines.length === 1
            ? startCharacter + lines[0].length
            : lines[lines.length - 1].length;

        return {
            start: { line: startLine, character: startCharacter },
            end: { line: endLine, character: endCharacter },
        };
    }

    /**
     * @param context The parse tree context to convert.
     *
     * @returns The range of the context, or undefined if it has no start token.
     */
    public static contextRange(context: ParserRuleContext): Range | undefined {
        const startToken = context.start;
        if (!startToken) {
            return undefined;
        }

        const startRange = ParseTreeUtilities.tokenRange(startToken);
        const stopToken = context.stop;
        if (!stopToken) {
            return startRange;
        }

        const stopRange = ParseTreeUtilities.tokenRange(stopToken);

        return { start: startRange.start, end: stopRange.end };
    }

    /**
     * Finds the first token in a context, optionally restricted to a token type.
     *
     * @param context The context to search.
     * @param tokenType The token type to look for, or undefined for the first token.
     *
     * @returns The token, if found.
     */
    public static findToken(context: ParserRuleContext, tokenType?: number): Token | undefined {
        if (context.start && (tokenType === undefined || context.start.type === tokenType)) {
            return context.start;
        }

        for (const child of context.children) {
            if (child instanceof TerminalNode) {
                if (tokenType === undefined || child.symbol.type === tokenType) {
                    return child.symbol;
                }
            } else if (child instanceof ParserRuleContext) {
                const token = ParseTreeUtilities.findToken(child, tokenType);
                if (token) {
                    return token;
                }
            }
        }

        return undefined;
    }
}
