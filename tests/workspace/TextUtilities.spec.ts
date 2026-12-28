/*
 * Copyright (c) Mike Lischke. All rights reserved.
 * Licensed under the MIT License. See the LICENSE file in the project root for license information.
 */

import { describe, expect, it } from "vitest";

import { TextUtilities } from "../../src/workspace/TextUtilities.js";

describe("TextUtilities", () => {
    const text = "first\nsecond\nthird";

    it("Converts between positions and offsets", () => {
        expect(TextUtilities.offsetAt(text, { line: 0, character: 0 })).toBe(0);
        expect(TextUtilities.offsetAt(text, { line: 1, character: 3 })).toBe(9);
        expect(TextUtilities.offsetAt(text, { line: 5, character: 0 })).toBe(text.length);
        expect(TextUtilities.offsetAt(text, { line: 2, character: 100 })).toBe(text.length);
        expect(TextUtilities.positionAt(text, 9)).toEqual({ line: 1, character: 3 });
        expect(TextUtilities.positionAt(text, 0)).toEqual({ line: 0, character: 0 });
        expect(TextUtilities.positionAt(text, text.length)).toEqual({ line: 2, character: 5 });
        expect(TextUtilities.positionAt(text, -10)).toEqual({ line: 0, character: 0 });
    });

    it("Applies full and incremental content changes", () => {
        expect(TextUtilities.applyTextChange(text, { text: "replaced" })).toBe("replaced");
        expect(TextUtilities.applyTextChange(text, {
            range: { start: { line: 1, character: 0 }, end: { line: 1, character: 6 } },
            text: "SECOND",
        })).toBe("first\nSECOND\nthird");
        expect(TextUtilities.rangeOffset(text, {
            start: { line: 1, character: 0 },
            end: { line: 2, character: 0 },
        })).toEqual([6, 13]);
    });
});
