import { createServer } from "vite";
import { ViteNodeRunner } from "vite-node/client";
import { ViteNodeServer } from "vite-node/server";

export type Parser = Awaited<ReturnType<typeof createParser>>;

export const createParser = async (config: { basePath: string; fetchConfigPath: string }) => {
    // Load ReVISit within a mock Vite server

    const server = await createServer({
        optimizeDeps: {
            noDiscovery: true,
            include: undefined,
        },
        define: {
            WRAPPER_BASE_PATH: JSON.stringify(config.basePath),
        },
    });

    const node = new ViteNodeServer(server);

    const runner = new ViteNodeRunner({
        root: server.config.root,
        base: server.config.base,
        fetchModule: (id) => node.fetchModule(id),
        resolveId: (id, importer) => node.resolveId(id, importer),
    });

    // Mock 'fetch' to read from the file system (see public/wrapper.mjs)
    server.ssrLoadModule(__dirname + "/wrapper.mjs");

    // Import the parser via 'getStudyConfig'
    const { getStudyConfig } = await runner.executeFile(config.basePath + config.fetchConfigPath);

    return {
        parse: async (path: string) =>
            await getStudyConfig("study", {
                configs: {
                    study: { path },
                },
            }),
        close: () => server.close(),
    };
};
