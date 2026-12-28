/*
 * Copyright (c) Mike Lischke. All rights reserved.
 * Licensed under the MIT License. See the LICENSE file in the project root for license information.
 */

import * as fs from "node:fs";
import * as path from "node:path";
import { pathToFileURL } from "node:url";

import { describe, expect, it } from "vitest";

import { NodePlatformService } from "../../src/node/NodePlatformService.js";

describe("NodePlatformService", () => {
    const platform = new NodePlatformService();

    it("Provides path and URI operations", () => {
        const filePath = platform.resolve("grammars", "Test.g4");
        expect(filePath).toBe(path.resolve("grammars", "Test.g4"));
        expect(platform.normalize("grammars/./Test.g4")).toBe(path.normalize("grammars/./Test.g4"));
        expect(platform.dirname("/a/b/Test.g4")).toBe(path.dirname("/a/b/Test.g4"));
        expect(platform.basename("/a/b/Test.g4", ".g4")).toBe("Test");
        expect(platform.extname("/a/b/Test.g4")).toBe(".g4");
        expect(platform.join("a", "b")).toBe(path.join("a", "b"));
        expect(platform.isAbsolute(filePath)).toBe(true);
        expect(platform.isAbsolute("grammars/Test.g4")).toBe(false);
        expect(platform.pathSeparator).toBe(path.sep);
        expect(platform.cwd).toBe(process.cwd());
        expect(platform.filePathToUri(filePath)).toBe(pathToFileURL(filePath).toString());
        expect(platform.uriToFilePath(platform.filePathToUri(filePath))).toBe(filePath);
    });

    it("Serves file overrides before the host file system", () => {
        const fileName = platform.resolve("tests", "does-not-exist.g4");
        const fileSystem = platform.createFileSystem(new Map([[fileName, "grammar Test;"]]));

        expect(fileSystem.existsSync(fileName)).toBe(true);
        expect(fileSystem.readFileSync(fileName)).toBe("grammar Test;");
        expect(platform.existsSync(fileName)).toBe(false);
    });

    it("Reads, writes and removes files in a temporary folder", () => {
        const tempDir = fs.mkdtempSync(path.join(process.cwd(), "tests", ".platform-"));
        try {
            const fileName = path.join(tempDir, "file.txt");
            platform.writeFileSync(fileName, "content");
            expect(platform.existsSync(fileName)).toBe(true);
            expect(platform.readFileSync(fileName)).toBe("content");
            expect(platform.statSync(fileName).isFile()).toBe(true);
            expect(platform.readdirSync(tempDir)).toEqual(["file.txt"]);
            expect(platform.realpathSync(fileName)).toBe(fileName.replaceAll("\\", "/"));
            platform.rmSync(fileName);
            expect(platform.existsSync(fileName)).toBe(false);
        } finally {
            fs.rmSync(tempDir, { recursive: true, force: true });
        }
    });

    it("Loads predicate functions from action files", () => {
        const tempDir = fs.mkdtempSync(path.join(process.cwd(), "tests", ".platform-"));
        try {
            const actionFile = path.join(tempDir, "actions.js");
            fs.writeFileSync(actionFile, "const truthy = () => true;\nconst falsy = () => false;\n", "utf8");
            const runPredicate = platform.loadPredicateFunction(actionFile);

            expect(runPredicate("truthy()")).toBe(true);
            expect(runPredicate("falsy()")).toBe(false);
        } finally {
            fs.rmSync(tempDir, { recursive: true, force: true });
        }
    });
});
