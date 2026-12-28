/*
 * Copyright (c) Mike Lischke. All rights reserved.
 * Licensed under the MIT License. See the LICENSE file in the project root for license information.
 */

import type { IPosition, IRange, ITextDocumentContentChange } from "../api/types.js";

/** Text and position utilities for 0-based, end-exclusive document positions. */
export class TextUtilities {
    /**
     * Computes the character offset for the given 0-based position in a text.
     *
     * @param text The text to inspect.
     * @param position The position to convert.
     *
     * @returns The character offset, clamped to the text length.
     */
    public static offsetAt(text: string, position: IPosition): number {
        let line = 0;
        let offset = 0;
        while (line < position.line) {
            const newline = text.indexOf("\n", offset);
            if (newline < 0) {
                return text.length;
            }

            offset = newline + 1;
            line++;
        }

        return Math.min(offset + position.character, text.length);
    }

    /**
     * Computes the 0-based position for the given character offset in a text.
     *
     * @param text The text to inspect.
     * @param offset The character offset to convert.
     *
     * @returns The position, clamped to the text length.
     */
    public static positionAt(text: string, offset: number): IPosition {
        const clamped = Math.max(0, Math.min(offset, text.length));
        const prefix = text.substring(0, clamped);
        const lines = prefix.split("\n");

        return {
            line: lines.length - 1,
            character: lines[lines.length - 1].length,
        };
    }

    /**
     * Applies a content change to the given text.
     *
     * @param text The original text.
     * @param change The change to apply.
     *
     * @returns The resulting text.
     */
    public static applyTextChange(text: string, change: ITextDocumentContentChange): string {
        if (!change.range) {
            return change.text;
        }

        const start = TextUtilities.offsetAt(text, change.range.start);
        const end = TextUtilities.offsetAt(text, change.range.end);

        return text.substring(0, start) + change.text + text.substring(end);
    }

    /**
     * @param text The text to inspect.
     * @param range The range to convert.
     *
     * @returns The start and end character offsets of the range.
     */
    public static rangeOffset(text: string, range: IRange): [number, number] {
        return [TextUtilities.offsetAt(text, range.start), TextUtilities.offsetAt(text, range.end)];
    }
}
