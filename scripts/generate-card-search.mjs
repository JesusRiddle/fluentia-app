import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { MODULES } from "../src/data/modules.js";
import { CONTENT_LANGUAGES } from "../src/pwa/contentManifest.js";

const output = new URL("../src/data/card-search/", import.meta.url);
const data = new URL("../public/data/", import.meta.url);


mkdirSync(output, { recursive: true });
const decks = MODULES.filter((module) => module.available).map((module) => ({
    id: module.id,
    cards: JSON.parse(readFileSync(new URL(module.file, data), "utf8")).cards,
}));

for (const language of CONTENT_LANGUAGES) {
    const index = Object.fromEntries(decks
        .map(({ id, cards }) => [id, cards
            .filter((card) => card.translations?.[language]?.trim())
            .map((card) => {
                const row = [card.id, card.es, card.translations[language]];
                const example = card.examples?.[language];
                if (example?.text?.trim() && example?.es?.trim()) {
                    row.push(example.es, example.text);
                }
                return row;
            })])
        .filter(([, rows]) => rows.length));
    writeFileSync(new URL(`${language}.json`, output), JSON.stringify(index) + "\n");
}
