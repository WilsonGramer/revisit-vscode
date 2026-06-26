import esbuild from "esbuild";
import fs from "node:fs";

fs.rmSync("dist", { recursive: true, force: true });

await esbuild.build({
    entryPoints: ["src/extension.ts"],
    bundle: true,
    sourcemap: true,
    outdir: "dist",
    format: "cjs",
    platform: "node",
    packages: "external",
});

fs.cpSync("public/", "dist/", { recursive: true });
