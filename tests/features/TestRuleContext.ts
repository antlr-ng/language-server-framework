/*
 * Copyright (c) Mike Lischke. All rights reserved.
 * Licensed under the MIT License. See the LICENSE file in the project root for license information.
 */

import { CommonToken, ParserRuleContext, type Token } from "antlr4ng";

/** Test parse tree context that carries an explicit rule index. */
export class TestRuleContext extends ParserRuleContext {
    private readonly index: number;

    public constructor(ruleIndex: number, start: Token | null, stop: Token | null) {
        super(null, 0);
        this.index = ruleIndex;
        this.start = start;
        this.stop = stop;
    }

    public override get ruleIndex(): number {
        return this.index;
    }

    /**
     * @param type The token type.
     * @param text The token text.
     * @param line The 1-based line number.
     * @param column The 0-based column.
     *
     * @returns A token positioned at the given location.
     */
    public static token(type: number, text: string, line = 1, column = 0): Token {
        const token = CommonToken.fromType(type, text);
        token.setLine(line);
        token.setCharPositionInLine(column);

        return token;
    }
}
