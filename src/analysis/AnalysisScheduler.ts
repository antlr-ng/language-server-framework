/*
 * Copyright (c) Mike Lischke. All rights reserved.
 * Licensed under the MIT License. See the LICENSE file in the project root for license information.
 */

import { CancellationTokenSource, DiagnosticSeverity, type CancellationToken } from "vscode-languageserver-protocol";

import type { IDiagnostic } from "../api/types.js";

/** A document analysis job. */
export interface IAnalysisJob {
    /** The document URI. */
    uri: string;

    /** The document version at scheduling time, if the document is open. */
    version?: number;

    /** The normalized file name of the analyzed document. */
    fileName: string;
}

/** Output of an analysis runner. */
export interface IAnalysisOutcome<T> {
    /** The analysis result passed to consumers. */
    result: T;

    /** Diagnostics grouped by normalized file name. */
    diagnosticsByFile: Map<string, IDiagnostic[]>;
}

/** Cached result of the last successful analysis for a document. */
export interface IAnalysisEntry<T> {
    uri: string;
    version?: number;
    fileName: string;
    result?: T;
    diagnostics: IDiagnostic[];
    diagnosticsByFile: Map<string, IDiagnostic[]>;
}

/** Runs one analysis job and returns its result and diagnostics. */
export type AnalysisRunner<T> = (job: IAnalysisJob, token: CancellationToken) => IAnalysisOutcome<T>;

/** Receives the cached entry after an analysis run completed. */
export type AnalysisResultListener<T> = (entry: IAnalysisEntry<T>) => void;

/**
 * Schedules debounced analyses, cancels superseded runs and caches the latest result per document.
 *
 * The runner is invoked with a cancellation token and its result is only published if no newer job for the same
 * document was scheduled in the meantime.
 */
export class AnalysisScheduler<T> {
    public static readonly defaultDebounce = 300;

    /** Default delay used for a fast diagnostics phase so errors appear while the user is typing. */
    public static readonly diagnosticsDebounce = 100;

    private readonly timers = new Map<string, ReturnType<typeof setTimeout>>();
    private readonly tokens = new Map<string, CancellationTokenSource>();
    private readonly entries = new Map<string, IAnalysisEntry<T>>();

    private readonly runner: AnalysisRunner<T>;
    private readonly listener: AnalysisResultListener<T>;
    private readonly debounce: number;
    private readonly diagnosticSource: string;
    private disposed = false;

    public constructor(runner: AnalysisRunner<T>, listener: AnalysisResultListener<T>,
        debounce = AnalysisScheduler.defaultDebounce, diagnosticSource = "language-server") {
        this.runner = runner;
        this.listener = listener;
        this.debounce = debounce;
        this.diagnosticSource = diagnosticSource;
    }

    /**
     * Schedules an analysis after the given delay. A pending job for the same document is cancelled.
     *
     * @param job The job to run.
     * @param delay The delay in milliseconds.
     */
    public schedule(job: IAnalysisJob, delay = this.debounce): void {
        this.cancel(job.uri);
        if (this.disposed) {
            return;
        }

        const timer = setTimeout(() => {
            this.timers.delete(job.uri);
            this.run(job);
        }, delay);

        this.timers.set(job.uri, timer);
    }

    /**
     * Runs an analysis immediately, cancelling a pending job for the same document.
     *
     * @param job The job to run.
     * @param externalToken An optional token that cancels this run when the caller is cancelled.
     *
     * @returns The analysis entry, or undefined if the scheduler is disposed or the run was cancelled.
     */
    public analyze(job: IAnalysisJob, externalToken?: CancellationToken): IAnalysisEntry<T> | undefined {
        if (externalToken?.isCancellationRequested) {
            return undefined;
        }

        this.cancel(job.uri);
        if (this.disposed) {
            return undefined;
        }

        return this.run(job, externalToken);
    }

    /**
     * @param uri The document URI.
     *
     * @returns The latest analysis entry for the document, if any.
     */
    public get(uri: string): IAnalysisEntry<T> | undefined {
        return this.entries.get(uri);
    }

    /**
     * @returns All cached analysis entries.
     */
    public get values(): Array<IAnalysisEntry<T>> {
        return [...this.entries.values()];
    }

    /**
     * Cancels a pending or in-flight analysis for the document without dropping its cached result.
     *
     * @param uri The document URI.
     */
    public cancel(uri: string): void {
        const timer = this.timers.get(uri);
        if (timer) {
            clearTimeout(timer);
            this.timers.delete(uri);
        }

        const source = this.tokens.get(uri);
        if (source) {
            this.tokens.delete(uri);
            source.cancel();
        }
    }

    /**
     * Cancels a pending analysis and removes the cached result for a closed document.
     *
     * @param uri The document URI.
     */
    public remove(uri: string): void {
        this.cancel(uri);
        this.entries.delete(uri);
    }

    /** Cancels all pending analyses and drops all cached results. */
    public clear(): void {
        for (const uri of [...this.timers.keys()]) {
            this.cancel(uri);
        }

        for (const uri of [...this.tokens.keys()]) {
            this.cancel(uri);
        }

        this.entries.clear();
    }

    /** Stops all scheduled work and releases the cached results. */
    public dispose(): void {
        if (this.disposed) {
            return;
        }

        this.disposed = true;
        this.clear();
    }

    private run(job: IAnalysisJob, externalToken?: CancellationToken): IAnalysisEntry<T> | undefined {
        const source = new CancellationTokenSource();
        const token = source.token;
        this.tokens.set(job.uri, source);

        let subscription: { dispose(): void; } | undefined;
        if (externalToken) {
            if (externalToken.isCancellationRequested) {
                source.cancel();
            } else {
                subscription = externalToken.onCancellationRequested(() => {
                    source.cancel();
                });
            }
        }

        let outcome: IAnalysisOutcome<T> | undefined;
        let diagnosticsByFile: Map<string, IDiagnostic[]>;
        try {
            outcome = this.runner(job, token);
            diagnosticsByFile = outcome.diagnosticsByFile;
        } catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            diagnosticsByFile = new Map<string, IDiagnostic[]>([[
                job.fileName,
                [{
                    range: {
                        start: { line: 0, character: 0 },
                        end: { line: 0, character: 0 },
                    },
                    severity: DiagnosticSeverity.Error,
                    message,
                    source: this.diagnosticSource,
                }],
            ]]);
        } finally {
            subscription?.dispose();
        }

        if (token.isCancellationRequested || this.tokens.get(job.uri) !== source) {
            return undefined;
        }

        this.tokens.delete(job.uri);
        source.dispose();

        const entry: IAnalysisEntry<T> = {
            uri: job.uri,
            fileName: job.fileName,
            diagnostics: diagnosticsByFile.get(job.fileName) ?? [],
            diagnosticsByFile,
        };
        if (job.version !== undefined) {
            entry.version = job.version;
        }

        if (outcome) {
            entry.result = outcome.result;
        }

        this.entries.set(job.uri, entry);
        this.listener(entry);

        return entry;
    }
}
