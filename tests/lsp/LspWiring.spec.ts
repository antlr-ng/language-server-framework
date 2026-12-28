/*
 * Copyright (c) Mike Lischke. All rights reserved.
 * Licensed under the MIT License. See the LICENSE file in the project root for license information.
 */

import { PassThrough } from "node:stream";

import { describe, expect, it } from "vitest";

import {
    InitializedNotification, InitializeRequest, NotificationType, RequestType, RequestType0, ResponseError,
    ShutdownRequest,
} from "../../src/index.js";
import { createConnection, StreamMessageReader, StreamMessageWriter, type Connection } from "../../src/node.js";

const createConnectionPair = (): { server: Connection; client: Connection; dispose: () => void; } => {
    const clientToServer = new PassThrough();
    const serverToClient = new PassThrough();
    const server = createConnection(
        new StreamMessageReader(clientToServer),
        new StreamMessageWriter(serverToClient),
    );
    const client = createConnection(
        new StreamMessageReader(serverToClient),
        new StreamMessageWriter(clientToServer),
    );
    server.listen();
    client.listen();

    return {
        server,
        client,
        dispose: (): void => {
            client.dispose();
            server.dispose();
        },
    };
};

describe("LSP wiring", () => {
    it("Serves requests and notifications through the official connection API", async () => {
        const { server, client, dispose } = createConnectionPair();
        try {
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
            dispose();
        }
    });

    it("Handles the LSP lifecycle and maps ResponseError", async () => {
        const { server, client, dispose } = createConnectionPair();
        try {
            let shutdowns = 0;
            const failing = new RequestType0<void, void>("test/failing");

            server.onInitialize(() => {
                return {
                    capabilities: { hoverProvider: true },
                    serverInfo: { name: "test-server" },
                };
            });
            server.onInitialized(() => {
                // Nothing to do; the notification exercises the standard hook.
            });
            server.onShutdown(() => {
                shutdowns++;
            });
            server.onRequest(failing, () => {
                throw new ResponseError(-32602, "Invalid test params");
            });

            const initialized = await client.sendRequest(InitializeRequest.type, {
                processId: null,
                rootUri: null,
                capabilities: {},
            });
            expect(initialized).toMatchObject({
                capabilities: { hoverProvider: true },
                serverInfo: { name: "test-server" },
            });

            await client.sendNotification(InitializedNotification.type, {});
            await expect(client.sendRequest(failing)).rejects.toMatchObject({
                code: -32602,
                message: "Invalid test params",
            });

            await client.sendRequest(ShutdownRequest.type);
            expect(shutdowns).toBe(1);
        } finally {
            dispose();
        }
    });
});
