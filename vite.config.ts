import { builtinModules } from "node:module";

import { defineConfig, esmExternalRequirePlugin } from "vite";

const nodeBuiltins = builtinModules.flatMap((moduleName) => {
    return [moduleName, `node:${moduleName}`];
});

const runtimeDependencies = [
    "antlr4ng",
    "vscode-languageserver",
    "vscode-languageserver-protocol",
];

export default defineConfig(({ mode }) => {
    return {
        plugins: [
            // Bundled CommonJS dependencies still call require() for Node builtins. Convert those calls into ESM
            // imports so the library output does not need a require function.
            esmExternalRequirePlugin({ external: nodeBuiltins }),
        ],
        build: {
            outDir: "out",
            target: "node24",
            minify: false,
            // Inline source maps work in debuggers without fetching the map via a separate file, which some consumers
            // cannot resolve. Production builds omit source maps entirely.
            sourcemap: mode === "debug" ? "inline" : false,
            lib: {
                entry: {
                    browser: "src/browser.ts",
                    index: "src/index.ts",
                    node: "src/node.ts",
                },
                formats: ["es"],
                fileName: (_format, entryName) => {
                    return `${entryName}.mjs`;
                },
            },
            rollupOptions: {
                external: (id) => {
                    return nodeBuiltins.includes(id)
                        || runtimeDependencies.some((dependency) => {
                            return id === dependency || id.startsWith(`${dependency}/`);
                        });
                },
                output: {
                    chunkFileNames: "chunks/[name]-[hash].mjs",
                },
            },
        },
    };
});
