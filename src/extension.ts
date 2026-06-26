import * as vscode from "vscode";
import fs from "node:fs";
import { parse as parseWithSourceMap, Pointers } from "json-source-map";
import { createParser, Parser } from "./parse";

let workspacePath: string;
let parser: Parser;

const diagnosticCollection = vscode.languages.createDiagnosticCollection("revisit");
const log = vscode.window.createOutputChannel("revisit");

export const activate = async (context: vscode.ExtensionContext) => {
    if (!vscode.workspace.workspaceFolders) {
        return;
    }

    workspacePath = vscode.workspace.workspaceFolders[0].uri.fsPath;

    // Only run the extension if within a package named 'revisit'
    try {
        const packageJson = JSON.parse(fs.readFileSync(`${workspacePath}/package.json`, "utf8"));
        if (packageJson.name !== "revisit") return;
    } catch {
        return;
    }

    log.appendLine("Initializing ReVISit extension");

    try {
        parser = await createParser({
            basePath: workspacePath,
            fetchConfigPath: "/src/utils/fetchConfig.ts",
        });
    } catch (error: any) {
        log.appendLine(`Error creating parser: ${error.toString()}`);
        vscode.window.showErrorMessage(
            "Could not initialize the ReVISit extension. Try running 'yarn' to install dependencies, and then restart VS Code.",
        );
        return;
    }

    log.appendLine("ReVISit extension initialized");

    vscode.workspace.textDocuments.forEach(update);
    vscode.workspace.onDidOpenTextDocument(update);
    vscode.workspace.onDidSaveTextDocument(update);
    vscode.workspace.onDidCloseTextDocument(close);

    context.subscriptions.push(diagnosticCollection);
};

const update = async (document: vscode.TextDocument) => {
    if (!document.uri.fsPath.endsWith("/config.json")) {
        return;
    }

    const path = document.uri.path.slice(workspacePath.length + 1);

    let pointers: Pointers;
    let parsedConfig: any;
    try {
        pointers = parseWithSourceMap(document.getText()).pointers;
        parsedConfig = await parser.parse(path);
    } catch (error) {
        diagnosticCollection.set(document.uri, [
            {
                severity: vscode.DiagnosticSeverity.Error,
                range: new vscode.Range(new vscode.Position(0, 0), new vscode.Position(0, 1)),
                message: `parse error: ${error}`,
                source: "revisit",
            },
        ]);

        return;
    }

    const convertDiagnostic = (
        diagnostic: any,
        severity: vscode.DiagnosticSeverity,
    ): vscode.Diagnostic[] => {
        if (
            diagnostic.category === "invalid-config" ||
            diagnostic.category === "invalid-library-config"
        ) {
            // Use the JSON schema validation errors instead
            return [];
        }

        // Remove trailing slash
        const instancePath = diagnostic.instancePath.replace(/\/$/, "");

        if (!(instancePath in pointers)) {
            return [];
        }

        const { value: start, valueEnd: end } = pointers[instancePath];

        let { message } = diagnostic;
        if ("action" in diagnostic.params && typeof diagnostic.params.action === "string") {
            message += `\n${diagnostic.params.action}`;
        }

        return [
            {
                severity,
                range: new vscode.Range(
                    new vscode.Position(start.line, start.column),
                    new vscode.Position(end.line, end.column),
                ),
                message,
                code: diagnostic.category,
                source: "revisit",
            },
        ];
    };

    const diagnostics = [
        ...parsedConfig.errors.flatMap((error: any) =>
            convertDiagnostic(error, vscode.DiagnosticSeverity.Error),
        ),
        ...parsedConfig.warnings.flatMap((warning: any) =>
            convertDiagnostic(warning, vscode.DiagnosticSeverity.Warning),
        ),
    ];

    diagnosticCollection.set(document.uri, diagnostics);
};

const close = async (document: vscode.TextDocument) => {
    diagnosticCollection.delete(document.uri);
    await parser?.close();
};
