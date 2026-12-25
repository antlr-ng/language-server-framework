/*
 * Copyright (c) Mike Lischke. All rights reserved.
 * Licensed under the MIT License. See the LICENSE file in the project root for license information.
 */

import { describe, expect, it } from "vitest";

import * as entry from "../src/index.js";

describe("language-server-framework scaffold", () => {
    it("loads the ESM entry point", () => {
        expect(entry).toBeDefined();
    });
});
