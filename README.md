# ReVISit VS Code extension

This extension displays [ReVISit](https://revisit.dev/) parser warnings and errors directly in VS Code.

## Installation

```console
$ npm install
$ npm run install-extension
```

Then restart VS Code.

The extension will activate in workspaces containing a `package.json` file whose `name` field is set to `revisit`.

## How it works

The extension loads the parser from source (at `/src/utils/fetchConfig.ts`) and mocks `fetch` to load from the file system. When a `config.json` file is saved, the extension passes its path to the parser and displays the same warnings and errors that would appear on the web view. See https://revisit.dev/docs/designing-studies/parser-errors/ for the full list.
