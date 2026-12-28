/*
 * Copyright (c) Mike Lischke. All rights reserved.
 * Licensed under the MIT License. See the LICENSE file in the project root for license information.
 */

import { describe, expect, it } from "vitest";

import { AnalysisScheduler } from "../../src/analysis/AnalysisScheduler.js";
import { CancellationTokenSource, DiagnosticSeverity, type CancellationToken } from "../../src/index.js";

describe("AnalysisScheduler", () => {
    it("Links an external cancellation token to the running analysis", () => {
        const externalSource = new CancellationTokenSource();
        const job = { uri: "file:///Test.g4", fileName: "Test.g4" };
        const results: string[] = [];
        let runnerToken: CancellationToken | undefined;
        const scheduler = new AnalysisScheduler<string>((currentJob, token) => {
            runnerToken = token;
            externalSource.cancel();

            return {
                result: "done",
                diagnosticsByFile: new Map([[currentJob.fileName, []]]),
            };
        }, () => {
            results.push("result");
        });

        expect(scheduler.analyze(job, externalSource.token)).toBeUndefined();
        expect(runnerToken?.isCancellationRequested).toBe(true);
        expect(results).toEqual([]);
        scheduler.dispose();
    });

    it("Ignores analyses with an already canceled external token", () => {
        const externalSource = new CancellationTokenSource();
        externalSource.cancel();
        const externalToken = externalSource.token;
        const job = { uri: "file:///Test.g4", fileName: "Test.g4" };
        let called = false;
        const scheduler = new AnalysisScheduler<string>(() => {
            called = true;

            return {
                result: "done",
                diagnosticsByFile: new Map([[job.fileName, []]]),
            };
        }, () => {
            // No result is expected for a canceled analysis.
        });

        expect(scheduler.analyze(job, externalToken)).toBeUndefined();
        expect(called).toBe(false);
        scheduler.dispose();
    });

    it("Caches results and reports runner failures as diagnostics with the configured source", () => {
        const job = { uri: "file:///Test.g4", fileName: "Test.g4" };
        const reported: Array<{ source: string; message: string; severity: DiagnosticSeverity; }> = [];
        const scheduler = new AnalysisScheduler<string>(() => {
            throw new Error("analysis failed");
        }, (entry) => {
            const diagnostic = entry.diagnostics[0];
            reported.push({
                source: diagnostic.source,
                message: diagnostic.message,
                severity: diagnostic.severity,
            });
        }, 300, "test-server");

        const entry = scheduler.analyze(job);
        expect(entry?.version).toBeUndefined();
        expect(entry?.diagnostics).toHaveLength(1);
        expect(reported).toEqual([{
            source: "test-server",
            message: "analysis failed",
            severity: DiagnosticSeverity.Error,
        }]);
        expect(scheduler.get(job.uri)).toBe(entry);
        expect(scheduler.values).toEqual([entry]);

        scheduler.remove(job.uri);
        expect(scheduler.get(job.uri)).toBeUndefined();
        scheduler.dispose();
    });
});
