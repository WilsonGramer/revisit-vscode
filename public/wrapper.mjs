import fs from "node:fs/promises";

global.fetch = async (url) => {
    if (typeof url !== "string") {
        throw new Error(`Unsupported URL: ${url}`);
    }

    let path;
    if (url.startsWith("/public/")) {
        path = WRAPPER_BASE_PATH + url;
    } else if (url.startsWith("/libraries/")) {
        path = WRAPPER_BASE_PATH + "/public" + url;
    } else {
        throw new Error(`Unsupported path: ${url}`);
    }

    return {
        text: () => fs.readFile(path, "utf8"),
    };
};
