/*
 * Copyright (c) Mike Lischke. All rights reserved.
 * Licensed under the MIT License. See the LICENSE file in the project root for license information.
 */

import { describe, expect, it } from "vitest";

import { DocumentStore } from "../../src/workspace/DocumentStore.js";

describe("DocumentStore", () => {
    it("Opens, changes, lists and closes documents", () => {
        const store = new DocumentStore();
        const uri = "file:///Test.g4";
        store.open({ uri, languageId: "plaintext", version: 1, text: "first\nsecond" });

        expect(store.has(uri)).toBe(true);
        expect(store.get(uri)?.text).toBe("first\nsecond");
        expect(store.all).toHaveLength(1);

        const updated = store.change({ uri, version: 2 }, [{
            range: { start: { line: 0, character: 0 }, end: { line: 0, character: 5 } },
            text: "FIRST",
        }]);
        expect(updated.version).toBe(2);
        expect(updated.text).toBe("FIRST\nsecond");
        expect(store.get(uri)?.version).toBe(2);

        store.close(uri);
        expect(store.has(uri)).toBe(false);
        expect(store.all).toEqual([]);
    });

    it("Rejects changes for documents that are not open", () => {
        const store = new DocumentStore();
        expect(() => {
            store.change({ uri: "file:///Missing.g4", version: 2 }, []);
        }).toThrow("Document is not open: file:///Missing.g4");
    });
});
