const PAGE_SIZE = 8;

export function normalizeCardSearch(text) {
    return text.normalize("NFD")
        .replace(/\p{M}/gu, "")
        .toLowerCase()
        .replace(/[’']/g, "")
        .replace(/[^\p{L}\p{N}]+/gu, " ")
        .trim();
}

export function prepareCardSearch(index, modules) {
    return modules.flatMap((module) => {
        const topic = normalizeCardSearch(module.title);
        return (index[module.id] ?? []).map((row) => {
            const [id, spanish, translation, exampleSpanish, exampleTranslation] = row;
            const [es, translated, exampleEs = "", exampleTarget = ""] = row.slice(1).map(normalizeCardSearch);
            return {
                id, module, spanish, translation, exampleSpanish, exampleTranslation,
                topic, main: [es, translated], example: [exampleEs, exampleTarget],
            };
        });
    });
}

export function cardSearchPage({ index, query, page }) {
    const phrase = normalizeCardSearch(query);
    if (phrase.length < 2) return { count: 0, pages: 1, current: 1, rows: [] };
    const terms = [...new Set(phrase.split(" "))];
    const buckets = Array.from({ length: 5 }, () => []);
    let count = 0;

    for (const row of index) {
        const { topic, main, example } = row;
        // A topic can narrow a query (e.g. "coladera baño"), but cannot
        // create a hit by itself. At least one term must match card content.
        const inMain = (term) => main.some((field) => field.includes(term));
        const inExample = (term) => example.some((field) => field.includes(term));
        if (!terms.every((term) => inMain(term) || inExample(term) || topic.includes(term)) ||
            !terms.some((term) => inMain(term) || inExample(term))) continue;

        const mainPhrase = main.some((field) => ` ${field} `.includes(` ${phrase} `));
        const examplePhrase = example.some((field) => ` ${field} `.includes(` ${phrase} `));
        const score = main.includes(phrase) ? 5
            : mainPhrase ? 4
            : terms.every(inMain) ? 3
            : examplePhrase ? 2
            : 1;

        buckets[score - 1].push(row);
        count++;
    }

    // Five discrete scores: stable buckets avoid sorting/copying every hit.
    const pages = Math.max(1, Math.ceil(count / PAGE_SIZE));
    const current = Math.max(1, Math.min(page, pages));
    let skip = (current - 1) * PAGE_SIZE;
    const rows = [];
    for (let score = 5; score > 0 && rows.length < PAGE_SIZE; score--) {
        const bucket = buckets[score - 1];
        if (skip >= bucket.length) { skip -= bucket.length; continue; }
        for (const row of bucket.slice(skip, skip + PAGE_SIZE - rows.length)) {
            const inMain = term => row.main.some(field => field.includes(term));
            const inExample = term => row.example.some(field => field.includes(term));
            const examplePhrase = row.example.some(field => ` ${field} `.includes(` ${phrase} `));
            rows.push({ ...row, score, showExample: Boolean(row.exampleSpanish && (examplePhrase ||
                terms.some(term => !inMain(term) && inExample(term)))) });
        }
        skip = 0;
    }
    return { count, pages, current, rows };
}
