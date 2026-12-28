/*
 * Copyright (c) Mike Lischke. All rights reserved.
 * Licensed under the MIT License. See the LICENSE file in the project root for license information.
 */

import { describe, expect, it } from "vitest";

import {
    NotificationType, RequestType, RequestType0, ResponseError, ShutdownRequest,
} from "../../src/index.js";
import { LspTestHarness } from "../../src/node.js";

describe("LSP wiring", () => {
    it("Serves requests and notifications through the official connection API", async () => {
        const harness = new LspTestHarness();
        try {
            const { server, client } = harness;
            const sum = new RequestType<{ a: number; b: number; }, number, void>("test/sum");
            const note = new NotificationType<{ value: number; }>("test/note");
            const clientNote = new NotificationType<number>("client/note");
            let receivedNote = 0;
            let clientReceived = 0;
            const clientNotified = new Promise<void>((resolve) => {
                client.onNotification(clientNote, (value) => {
                    clientReceived = value;
                    resolve();
                });
            });

            server.onRequest(sum, (params, token) => {
                return token.isCancellationRequested ? -1 : params.a + params.b;
            });
            server.onNotification(note, (params) => {
                receivedNote = params.value;
            });

            expect(await client.sendRequest(sum, { a: 2, b: 3 })).toBe(5);
            await client.sendNotification(note, { value: 7 });
            await server.sendNotification(clientNote, 9);
            await clientNotified;

            expect(receivedNote).toBe(7);
            expect(clientReceived).toBe(9);
        } finally {
            harness.dispose();
        }
    });

    it("Handles the LSP lifecycle and maps ResponseError", async () => {
        const harness = new LspTestHarness();
        try {
            const { server, client } = harness;
            let shutdowns = 0;
            let initialized = 0;
            const initializedNotification = new Promise<void>((resolve) => {
                server.onInitialized(() => {
                    initialized++;
                    resolve();
                });
            });
            const failing = new RequestType0<void, void>("test/failing");

            server.onInitialize(() => {
                return {
                    capabilities: { hoverProvider: true },
                    serverInfo: { name: "test-server" },
                };
            });
            server.onShutdown(() => {
                shutdowns++;
            });
            server.onRequest(failing, () => {
                throw new ResponseError(-32602, "Invalid test params");
            });

            const result = await harness.initialize({
                capabilities: { general: { positionEncodings: ["utf-16"] } },
            });
            await initializedNotification;
            expect(result).toMatchObject({
                capabilities: { hoverProvider: true },
                serverInfo: { name: "test-server" },
            });
            expect(initialized).toBe(1);

            await expect(client.sendRequest(failing)).rejects.toMatchObject({
                code: -32602,
                message: "Invalid test params",
            });

            await client.sendRequest(ShutdownRequest.type);
            expect(shutdowns).toBe(1);
        } finally {
            harness.dispose();
        }
    });
});
