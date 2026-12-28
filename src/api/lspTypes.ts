/*
 * Copyright (c) Mike Lischke. All rights reserved.
 * Licensed under the MIT License. See the LICENSE file in the project root for license information.
 */

/**
 * Re-exports the official LSP types and protocol definitions from `vscode-languageserver-protocol`.
 *
 * The framework does not define its own LSP wire types; consumers and adapters use the official protocol
 * declarations directly.
 */
export * from "vscode-languageserver-protocol";
