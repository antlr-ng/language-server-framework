/*
 * Copyright (c) Mike Lischke. All rights reserved.
 * Licensed under the MIT License. See the LICENSE file in the project root for license information.
 */

import type {
    DiagnosticSeverity, DiagnosticTag, FileChangeType, FoldingRangeKind,
} from "vscode-languageserver-protocol";

/** A position in a document, using LSP conventions: 0-based lines and columns. */
export interface IPosition {
    line: number;
    character: number;
}

/** A range in a document, using LSP conventions: 0-based positions, the end position is exclusive. */
export interface IRange {
    start: IPosition;
    end: IPosition;
}

/** A range within a specific document. */
export interface ILocation {
    uri: string;
    range: IRange;
}

/** A diagnostic related to another location. */
export interface IDiagnosticRelatedInformation {
    location: ILocation;
    message: string;
}

/** A diagnostic reported by an analysis run. */
export interface IDiagnostic {
    range: IRange;
    severity: DiagnosticSeverity;
    message: string;
    code?: string;
    source: string;
    relatedInformation?: IDiagnosticRelatedInformation[];
    tags?: DiagnosticTag[];
}

/** Link target of a document reference. */
export interface IDocumentLink {
    range: IRange;
    target: string;
    tooltip?: string;
}

/** A foldable region of a document. */
export interface IFoldingRange {
    startLine: number;
    endLine: number;
    kind?: FoldingRangeKind;
}

/** A selection range with a parent chain from the innermost to the outermost range. */
export interface ISelectionRange {
    range: IRange;
    parent?: ISelectionRange;
}

/** An open document with its language identifier, version and current text. */
export interface ITextDocumentItem {
    uri: string;
    languageId: string;
    version: number;
    text: string;
}

/** Identifies a document by its URI. */
export interface ITextDocumentIdentifier {
    uri: string;
}

/** Identifies a document version by URI. */
export interface IVersionedTextDocumentIdentifier {
    uri: string;
    version: number;
}

/**
 * A content change for a document. A missing range means the change replaces the entire document text.
 */
export interface ITextDocumentContentChange {
    range?: IRange;
    text: string;
}

/** Kind of a file system change reported by the client. */
export interface IFileEvent {
    uri: string;
    type: FileChangeType;
}

/** State of an analysis run for a document. */
export type AnalysisState = "valid" | "degraded";

/** The analysis phase that produced an analysis change event. */
export type AnalysisPhase = "diagnostics" | "model";

/** Diagnostics of a document after an analysis phase completed. */
export interface IDiagnosticsChangedEvent {
    uri: string;
    diagnostics: IDiagnostic[];
    version?: number;
}

/** Analysis state change for a document. */
export interface IAnalysisChangedEvent {
    uri: string;
    state: AnalysisState;
    version?: number;
    phase?: AnalysisPhase;
}

/** Function that evaluates a predicate expression from an action file. */
export type PredicateFunction = (predicate: string) => boolean;

/** Minimal file statistics required by analysis tools. */
export interface IFileStats {
    isDirectory(): boolean;
    isFile(): boolean;
    isSymbolicLink(): boolean;
}

/** Synchronous file system abstraction usable by analysis tools and language service code. */
export interface IFileSystem {
    existsSync(fileName: string): boolean;
    readFileSync(fileName: string, encoding?: string): string;
    writeFileSync(fileName: string, content: string, options?: { encoding?: string; }): void;
    mkdirSync(fileName: string, options?: { recursive?: boolean; }): void;
    readdirSync(directory: string, options?: string | { encoding?: string; }): string[];
    statSync(fileName: string): IFileStats;
    rmSync(fileName: string, options?: { recursive?: boolean; force?: boolean; }): void;
    realpathSync(fileName: string, options?: string | { encoding?: string; }): string;
}

/** Host platform services injected into host-neutral language service code. */
export interface IPlatformService extends IFileSystem {
    /** The platform-specific path separator. */
    readonly pathSeparator: string;

    /** The current working directory of the process. */
    readonly cwd: string;

    /**
     * Resolves a sequence of path segments.
     *
     * @param segments The segments to resolve.
     *
     * @returns The resolved absolute path.
     */
    resolve(...segments: string[]): string;

    /**
     * @param filePath The path to normalize.
     *
     * @returns The normalized path.
     */
    normalize(filePath: string): string;

    /**
     * @param filePath The path to inspect.
     *
     * @returns The directory part of the path.
     */
    dirname(filePath: string): string;

    /**
     * @param filePath The path to inspect.
     * @param suffix An optional suffix to remove from the result.
     *
     * @returns The last path segment.
     */
    basename(filePath: string, suffix?: string): string;

    /**
     * @param filePath The path to inspect.
     *
     * @returns The file extension including the leading dot, or an empty string.
     */
    extname(filePath: string): string;

    /**
     * @param segments The segments to join.
     *
     * @returns The joined path.
     */
    join(...segments: string[]): string;

    /**
     * @param filePath The path to inspect.
     *
     * @returns Whether the path is absolute.
     */
    isAbsolute(filePath: string): boolean;

    /**
     * @param filePath The file path to convert.
     *
     * @returns The file URL for the path.
     */
    filePathToUri(filePath: string): string;

    /**
     * @param uri The file URL to convert.
     *
     * @returns The file path for the URL.
     */
    uriToFilePath(uri: string): string;

    /**
     * Creates a file system view that serves the given in-memory file contents before consulting the host.
     *
     * @param fileOverrides The file contents keyed by file name.
     *
     * @returns The file system view.
     */
    createFileSystem(fileOverrides?: Map<string, string>): IFileSystem;

    /**
     * Loads a predicate function from an action file.
     *
     * @param actionFile The file containing the predicate implementations.
     *
     * @returns The predicate function.
     */
    loadPredicateFunction(actionFile: string): PredicateFunction;
}
