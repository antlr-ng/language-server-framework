# language-server-framework

A framework for building language servers for languages parsed with antlr-ng. It provides generic language-server
infrastructure: document synchronization and incremental edits, debounced analysis scheduling with cancellation,
diagnostics publishing and hooks, semantic highlighting/outline/folding helpers, completion and navigation interfaces,
and LSP wiring for Node and browser workers.

The `.g4` grammar language server in [antlr-ng/language-server](https://github.com/antlr-ng/language-server) is the
first consumer.
