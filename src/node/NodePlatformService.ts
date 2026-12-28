/*
 * Copyright (c) Mike Lischke. All rights reserved.
 * Licensed under the MIT License. See the LICENSE file in the project root for license information.
 */

import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import * as vm from "node:vm";

import type { IFileStats, IFileSystem, IPlatformService, PredicateFunction } from "../api/types.js";
import { NodeFileSystem } from "./NodeFileSystem.js";

/** Node.js implementation of the host platform services. */
export class NodePlatformService implements IPlatformService {
    private readonly fileSystem = new NodeFileSystem();

    public get pathSeparator(): string {
        return path.sep;
    }

    public get cwd(): string {
        return process.cwd();
    }

    public resolve(...segments: string[]): string {
        return path.resolve(...segments);
    }

    public normalize(filePath: string): string {
        return path.normalize(filePath);
    }

    public dirname(filePath: string): string {
        return path.dirname(filePath);
    }

    public basename(filePath: string, suffix?: string): string {
        return path.basename(filePath, suffix);
    }

    public extname(filePath: string): string {
        return path.extname(filePath);
    }

    public join(...segments: string[]): string {
        return path.join(...segments);
    }

    public isAbsolute(filePath: string): boolean {
        return path.isAbsolute(filePath);
    }

    public filePathToUri(filePath: string): string {
        return pathToFileURL(filePath).toString();
    }

    public uriToFilePath(uri: string): string {
        return fileURLToPath(uri);
    }

    public existsSync(fileName: string): boolean {
        return this.fileSystem.existsSync(fileName);
    }

    public readFileSync(fileName: string): string {
        return this.fileSystem.readFileSync(fileName);
    }

    public writeFileSync(fileName: string, content: string): void {
        this.fileSystem.writeFileSync(fileName, content);
    }

    public mkdirSync(fileName: string, options?: { recursive?: boolean; }): void {
        this.fileSystem.mkdirSync(fileName, options);
    }

    public readdirSync(directory: string): string[] {
        return this.fileSystem.readdirSync(directory);
    }

    public statSync(fileName: string): IFileStats {
        return this.fileSystem.statSync(fileName);
    }

    public rmSync(fileName: string, options?: { recursive?: boolean; force?: boolean; }): void {
        this.fileSystem.rmSync(fileName, options);
    }

    public realpathSync(fileName: string): string {
        return this.fileSystem.realpathSync(fileName);
    }

    public createFileSystem(fileOverrides?: Map<string, string>): IFileSystem {
        return new NodeFileSystem(fileOverrides);
    }

    public loadPredicateFunction(actionFile: string): PredicateFunction {
        const code = fs.readFileSync(actionFile, { encoding: "utf-8" }) + `
        const runPredicate = (predicate) => eval(predicate);
        runPredicate;
        `;

        return vm.runInNewContext(code) as PredicateFunction;
    }
}
