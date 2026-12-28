/*
 * Copyright (c) Mike Lischke. All rights reserved.
 * Licensed under the MIT License. See the LICENSE file in the project root for license information.
 */

import { PassThrough } from "node:stream";

import {
    InitializedNotification, InitializeRequest, type InitializeParams, type InitializeResult,
} from "vscode-languageserver-protocol";
import {
    createConnection, StreamMessageReader, StreamMessageWriter, type Connection,
} from "vscode-languageserver/node";

/**
 * In-process client/server LSP connection pair for editor-free tests.
 *
 * The server and client connections are wired through two Node streams. Tests can register handlers on either
 * connection and exchange requests and notifications directly.
 */
export class LspTestHarness {
    public readonly client: Connection;
    public readonly server: Connection;

    private disposed = false;

    public constructor() {
        const clientToServer = new PassThrough();
        const serverToClient = new PassThrough();
        this.server = createConnection(
            new StreamMessageReader(clientToServer),
            new StreamMessageWriter(serverToClient),
        );
        this.client = createConnection(
            new StreamMessageReader(serverToClient),
            new StreamMessageWriter(clientToServer),
        );
        this.server.listen();
        this.client.listen();
    }

    /**
     * Sends the LSP initialize request and the initialized notification.
     *
     * @param params Optional overrides for the default initialize parameters.
     *
     * @returns The initialize result returned by the server.
     */
    public async initialize(params?: Partial<InitializeParams>): Promise<InitializeResult> {
        const request: InitializeParams = {
            processId: null,
            rootUri: null,
            capabilities: {},
            ...params,
        };
        const result = await this.client.sendRequest(InitializeRequest.type, request);
        await this.client.sendNotification(InitializedNotification.type, {});

        return result;
    }

    /** Disposes both connections. */
    public dispose(): void {
        if (this.disposed) {
            return;
        }

        this.disposed = true;
        this.client.dispose();
        this.server.dispose();
    }
}
