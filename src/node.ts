/*
 * Copyright (c) Mike Lischke. All rights reserved.
 * Licensed under the MIT License. See the LICENSE file in the project root for license information.
 */

/**
 * Node.js entry point of the antlr-ng language server framework.
 *
 * Re-exports the official `vscode-languageserver` Node API (connection creation, protocol types and helpers) and adds
 * the Node.js platform and file-system services. Browser workers import the `browser` entry point instead.
 */

export * from "vscode-languageserver/node";

export { NodeFileSystem } from "./node/NodeFileSystem.js";
export { NodePlatformService } from "./node/NodePlatformService.js";
export { LspTestHarness } from "./testing/LspTestHarness.js";
