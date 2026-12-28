/*
 * Copyright (c) Mike Lischke. All rights reserved.
 * Licensed under the MIT License. See the LICENSE file in the project root for license information.
 */

import type { Token } from "antlr4ng";
import type { Range, SemanticTokens, SemanticTokensLegend } from "vscode-languageserver-protocol";

import type { ILanguageFeatureConfig } from "../api/types.js";

interface IEncodedToken {
    line: number;
    character: number;
    length: number;
    tokenType: number;
    modifiers: number;
}

/** Maps lexer token types to semantic tokens using a configured token-to-highlight mapping. */
export class SemanticTokensProvider {
    private readonly rules = new Map<number, { typeIndex: number; modifierMask: number; }>();
    private readonly tokenTypes: string[] = [];
    private readonly tokenModifiers: string[] = [];

    public constructor(config: ILanguageFeatureConfig) {
        for (const rule of config.semanticTokens ?? []) {
            let typeIndex = this.tokenTypes.indexOf(rule.semanticType);
            if (typeIndex < 0) {
                typeIndex = this.tokenTypes.length;
                this.tokenTypes.push(rule.semanticType);
            }

            let modifierMask = 0;
            for (const modifier of rule.modifiers ?? []) {
                let modifierIndex = this.tokenModifiers.indexOf(modifier);
                if (modifierIndex < 0) {
                    modifierIndex = this.tokenModifiers.length;
                    this.tokenModifiers.push(modifier);
                }

                modifierMask += 2 ** modifierIndex;
            }

            this.rules.set(rule.tokenType, { typeIndex, modifierMask });
        }
    }

    /**
     * @returns The semantic token legend matching the configured token types and modifiers.
     */
    public get legend(): SemanticTokensLegend {
        return {
            tokenTypes: [...this.tokenTypes],
            tokenModifiers: [...this.tokenModifiers],
        };
    }

    /**
     * Converts lexer tokens into an LSP semantic token payload.
     *
     * @param tokens The lexer tokens to convert.
     * @param range An optional range to restrict the result to.
     *
     * @returns The encoded semantic tokens.
     */
    public getTokens(tokens: readonly Token[], range?: Range): SemanticTokens {
        const entries: IEncodedToken[] = [];
        for (const token of tokens) {
            if (token.type < 0) {
                continue;
            }

            const rule = this.rules.get(token.type);
            const text = token.text;
            if (!rule || !text) {
                continue;
            }

            const startLine = Math.max(0, token.line - 1);
            const startCharacter = Math.max(0, token.column);
            const segments = text.split(/\r\n|\r|\n/u);
            for (let index = 0; index < segments.length; index++) {
                const segment = segments[index];
                let character = index === 0 ? startCharacter : 0;
                let endCharacter = character + segment.length;
                if (endCharacter <= character) {
                    continue;
                }

                const line = startLine + index;
                if (range) {
                    if (line < range.start.line || line > range.end.line) {
                        continue;
                    }
                    if (line === range.start.line) {
                        character = Math.max(character, range.start.character);
                    }
                    if (line === range.end.line) {
                        endCharacter = Math.min(endCharacter, range.end.character);
                    }
                    if (endCharacter <= character) {
                        continue;
                    }
                }

                entries.push({
                    line,
                    character,
                    length: endCharacter - character,
                    tokenType: rule.typeIndex,
                    modifiers: rule.modifierMask,
                });
            }
        }

        entries.sort((lhs, rhs) => {
            return lhs.line - rhs.line || lhs.character - rhs.character;
        });

        const data: number[] = [];
        let previousLine = 0;
        let previousCharacter = 0;
        for (const entry of entries) {
            const deltaLine = entry.line - previousLine;
            const deltaStart = deltaLine === 0 ? entry.character - previousCharacter : entry.character;
            data.push(deltaLine, deltaStart, entry.length, entry.tokenType, entry.modifiers);
            previousLine = entry.line;
            previousCharacter = entry.character;
        }

        return { data };
    }
}
