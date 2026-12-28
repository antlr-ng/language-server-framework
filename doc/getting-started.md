# Getting Started

This guide shows how to build a small language server with the framework. The framework provides generic language
server infrastructure; the LSP transport and wire types come from the official
[`vscode-languageserver`](https://www.npmjs.com/package/vscode-languageserver) packages and are re-exported by the
framework entry points.

## Requirements

- Node.js 24 or newer.
- npm.

## Install

```sh
npm install @antlr-ng/language-server-framework
```

The package ships three entry points:

| Entry point | Contents |
|---|---|
| `@antlr-ng/language-server-framework` | Core: DTOs, documents, text utilities, scheduler, protocol types |
| `.../node` | Node API plus `NodePlatformService` and `NodeFileSystem` |
| `.../browser` | Browser API for web workers |

## A minimal Node server

Create a server that manages open documents, runs a debounced analysis and publishes diagnostics:

```ts
import {
    AnalysisScheduler, DiagnosticSeverity, DocumentStore, type IDiagnostic,
} from "@antlr-ng/language-server-framework";
import { createConnection, ResponseError, TextDocumentSyncKind } from "@antlr-ng/language-server-framework/node";

interface ITextAnalysis {
    words: number;
}

const connection = createConnection(process.stdin, process.stdout);
const documents = new DocumentStore();

const analyses = new AnalysisScheduler<ITextAnalysis>((job, token) => {
    const document = documents.get(job.uri);
    const diagnostics: IDiagnostic[] = [];
    if (!document) {
        return { result: { words: 0 }, diagnosticsByFile: new Map([[job.fileName, diagnostics]]) };
    }

    const text = document.text;
    const words = text.split(/\s+/u).filter((word) => {
        return word.length > 0;
    }).length;
    if (token.isCancellationRequested) {
        return { result: { words: 0 }, diagnosticsByFile: new Map([[job.fileName, diagnostics]]) };
    }
    if (words === 0) {
        diagnostics.push({
            range: { start: { line: 0, character: 0 }, end: { line: 0, character: 0 } },
            severity: DiagnosticSeverity.Warning,
            message: "The document is empty.",
            source: "my-language-server",
        });
    }

    return { result: { words }, diagnosticsByFile: new Map([[job.fileName, diagnostics]]) };
}, (entry) => {
    void connection.sendDiagnostics({ uri: entry.uri, diagnostics: entry.diagnostics });
}, AnalysisScheduler.diagnosticsDebounce, "my-language-server");

const schedule = (uri: string, version: number): void => {
    analyses.schedule({ uri, version, fileName: uri });
};

connection.onInitialize(() => {
    return {
        capabilities: {
            textDocumentSync: {
                openClose: true,
                change: TextDocumentSyncKind.Incremental,
                save: true,
            },
            documentSymbolProvider: true,
        },
        serverInfo: { name: "my-language-server" },
    };
});

connection.onInitialized(() => {
    // Register dynamic capabilities or watchers here.
});

connection.onDidOpenTextDocument((params) => {
    documents.open(params.textDocument);
    schedule(params.textDocument.uri, params.textDocument.version);
});

connection.onDidChangeTextDocument((params) => {
    const document = documents.change({
        uri: params.textDocument.uri,
        version: params.textDocument.version,
    }, params.contentChanges);
    schedule(document.uri, document.version);
});

connection.onDidCloseTextDocument((params) => {
    documents.close(params.textDocument.uri);
    analyses.remove(params.textDocument.uri);
});

connection.onDidSaveTextDocument((params) => {
    const document = documents.get(params.textDocument.uri);
    if (document) {
        schedule(document.uri, document.version);
    }
});

connection.onDocumentSymbol((params) => {
    if (!documents.has(params.textDocument.uri)) {
        throw new ResponseError(-32602, "The document is not open.");
    }

    return [];
});

connection.onShutdown(() => {
    analyses.dispose();
    documents.clear();
});

connection.listen();
```

The official `Connection` handles the LSP lifecycle (`initialize`, `shutdown`, `exit`, trace and cancellation). Use
`onInitialize`, `onInitialized`, `onShutdown` and `onExit` for server lifecycle work. Handlers that reject throw a
`ResponseError` with a JSON-RPC error code and message.

For custom requests and notifications use either typed protocol definitions or string methods:

```ts
import { NotificationType, RequestType } from "@antlr-ng/language-server-framework";

const getInfo = new RequestType<{ uri: string; }, { version: number; }, void>("my/getInfo");
const infoChanged = new NotificationType<{ uri: string; }>("my/infoChanged");

connection.onRequest(getInfo, (params, token) => {
    if (token.isCancellationRequested) {
        throw new ResponseError(-32800, "Request cancelled.");
    }

    return { version: 1 };
});
connection.onNotification(infoChanged, (params) => {
    // Handle the notification.
});
```

## Core building blocks

### DocumentStore

`DocumentStore` keeps open documents addressed by URI and applies incremental content changes:

```ts
const documents = new DocumentStore();
documents.open({ uri: "file:///grammar.txt", languageId: "plaintext", version: 1, text: "hello" });
const updated = documents.change({
    uri: "file:///grammar.txt",
    version: 2,
}, [{ range: { start: { line: 0, character: 0 }, end: { line: 0, character: 5 } }, text: "world" }]);

console.log(updated.text, documents.has("file:///grammar.txt"));
```

### TextUtilities

`TextUtilities` converts between 0-based positions and character offsets and applies text changes outside of a
`DocumentStore`:

```ts
import { TextUtilities } from "@antlr-ng/language-server-framework";

const text = "first\nsecond";
const offset = TextUtilities.offsetAt(text, { line: 1, character: 3 });
const position = TextUtilities.positionAt(text, offset);
const rangeOffsets = TextUtilities.rangeOffset(text, {
    start: { line: 0, character: 0 },
    end: { line: 0, character: 5 },
});
```

### AnalysisScheduler

`AnalysisScheduler<T>` schedules debounced work per document, cancels superseded runs, passes a `CancellationToken` to
the runner and caches the latest result. Results are grouped by `fileName` in `diagnosticsByFile`. The optional fourth
constructor argument sets the diagnostic source for failures thrown by the runner.

Use `scheduler.schedule(job, delay)` after edits, `scheduler.analyze(job)` for immediate work,
`scheduler.cancel(uri)`, `scheduler.remove(uri)` for closed documents and `scheduler.dispose()` on shutdown.

### Config-driven syntax features

`SemanticTokensProvider`, `DocumentSymbolProvider` (outline) and `FoldingRangeProvider` share an
`ILanguageFeatureConfig`. Token types and symbol kinds come from the generated lexer/parser; no antlr4-c3 dependency is
required.

```ts
import {
    DocumentSymbolProvider, FoldingRangeKind, FoldingRangeProvider, SemanticTokensProvider,
    SymbolKind, type ILanguageFeatureConfig,
} from "@antlr-ng/language-server-framework";
import { CharStream, CommonTokenStream } from "antlr4ng";
import { MyLexer, MyParser } from "./generated/index.js";

const config: ILanguageFeatureConfig = {
    semanticTokens: [
        { tokenType: MyLexer.IDENTIFIER, semanticType: "variable" },
        { tokenType: MyLexer.KEYWORD, semanticType: "keyword" },
    ],
    outline: [
        { ruleName: "functionDecl", kind: SymbolKind.Function, nameTokenType: MyLexer.IDENTIFIER },
    ],
    folding: [
        { ruleName: "functionDecl", kind: FoldingRangeKind.Region },
    ],
};

const semanticTokens = new SemanticTokensProvider(config);
const documentSymbols = new DocumentSymbolProvider(config);
const foldingRanges = new FoldingRangeProvider(config);

const lexer = new MyLexer(CharStream.fromString(text));
const tokens = lexer.getAllTokens();
const parser = new MyParser(new CommonTokenStream(lexer));
const tree = parser.document();

const semantic = semanticTokens.getTokens(tokens);
const symbols = documentSymbols.getDocumentSymbols(tree, parser.ruleNames);
const folding = foldingRanges.getFoldingRanges(tree, parser.ruleNames);
const legend = semanticTokens.legend;
```

Advertise `legend` in the server capability (`semanticTokensProvider.legend`) and return `semantic` from semantic
token requests. Use `ParseTreeUtilities` for token/context range conversions in custom providers.

### Completion and navigation interfaces

The framework defines provider interfaces; the consumer implements them with its own symbol model (antlr4-c3 is not a
framework dependency):

```ts
import type {
    ICompletionProvider, IDefinitionProvider, IHoverProvider, IReferenceProvider,
} from "@antlr-ng/language-server-framework";

const completion: ICompletionProvider = {
    getCompletion: (uri, position, context, token) => {
        // Return CompletionItem[] / CompletionList from your completion model.
        return [];
    },
};
```

`ICompletionProvider`, `IDefinitionProvider`, `IReferenceProvider` and `IHoverProvider` use official LSP result types
and accept the standard cancellation token and request context.

### Responsive serving

`vscode-languageserver` runs request handlers asynchronously and supports `$/cancelRequest`. Pass the handler's
`CancellationToken` to cooperative work, and use `CancellationTokenSource` to create linked tokens:

```ts
import { CancellationTokenSource } from "@antlr-ng/language-server-framework";

const source = new CancellationTokenSource();
const token = source.token;
source.cancel();
```

## Platform services in Node

`NodePlatformService` provides host-neutral access to the file system, paths, file URIs and predicate action files:

```ts
import { NodePlatformService } from "@antlr-ng/language-server-framework/node";

const platform = new NodePlatformService();
const filePath = platform.resolve("grammars", "Test.g4");
const uri = platform.filePathToUri(filePath);
const fileSystem = platform.createFileSystem(new Map([[filePath, "grammar Test;"]]));
const runPredicate = platform.loadPredicateFunction("/path/to/actions.js");

console.log(uri, fileSystem.readFileSync(filePath), runPredicate("allowed()"));
```

`createFileSystem(overrides)` returns a file system view that serves in-memory overrides before consulting the disk,
which is useful for analyzing unsaved editor content.

## Browser worker

For a browser worker, import the browser entry point instead of the Node entry point and connect it to a web worker
message port:

```ts
import {
    BrowserMessageReader, BrowserMessageWriter, createConnection,
} from "@antlr-ng/language-server-framework/browser";

const connection = createConnection(
    new BrowserMessageReader(self),
    new BrowserMessageWriter(self),
);
connection.listen();
```

## Testing a connection without an editor

`LspTestHarness` from the Node entry point creates a client and server connection pair over two `PassThrough` streams
and offers an `initialize()` helper that sends `initialize` plus `initialized`:

```ts
import { LspTestHarness } from "@antlr-ng/language-server-framework/node";

const harness = new LspTestHarness();
try {
    harness.server.onInitialize(() => {
        return { capabilities: { documentSymbolProvider: true }, serverInfo: { name: "test-server" } };
    });

    const result = await harness.initialize();
    expect(result.capabilities.documentSymbolProvider).toBe(true);
} finally {
    harness.dispose();
}
```

With `harness.client` and `harness.server`, tests can call `sendRequest(...)` and `sendNotification(...)` and inspect
the responses the server handlers produce. Avoid the raw `process.stdin`/`process.stdout` overload in in-process tests
because the Node connection installs process exit handling for stream end events.

## Next steps

- Use the official `vscode-languageserver` API for standard LSP features (`onDocumentSymbol`, `onCompletion`,
  `onDefinition`, `onReferences`, `onHover`, `onRenameRequest`, `onCodeAction`, `onDocumentFormatting`,
  `onFoldingRanges`, `onSelectionRanges`, `sendDiagnostics`, ...).
- Serve grammar-specific data through custom `RequestType`/`NotificationType` definitions.
- Keep analysis callbacks independent of the LSP layer so they can run in tests and in browser workers.
