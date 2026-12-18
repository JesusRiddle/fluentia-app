import { readdirSync, readFileSync, writeFileSync } from "node:fs";

import { classifyContentImage } from "./content-inventory.mjs";

const root = new URL("../", import.meta.url);
const missingImages = new Set();
const dataDirectory = new URL("../public/data/", import.meta.url);
const counts = {};

for (const file of readdirSync(dataDirectory).sort()) {
    if (!file.endsWith(".json")) continue;

    const data = JSON.parse(
        readFileSync(new URL(file, dataDirectory), "utf8")
    );

    if (!Array.isArray(data.cards)) {
        throw new Error(`${file}: falta el array cards.`);
    }

    counts[file] = data.cards.length;
    for (const { image_url } of data.cards) {
        if (typeof image_url === "string" && image_url.trim() && classifyContentImage(image_url, root, "public") === "optionalLocalMissing") missingImages.add(image_url);
    }
}

writeFileSync(
    new URL("../src/data/cardCounts.json", import.meta.url),
    JSON.stringify(counts, null, 2) + "\n",
    "utf8"
);
writeFileSync(new URL("../src/data/optionalMissingImages.json", import.meta.url), JSON.stringify([...missingImages].sort()) + "\n");
