import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { getContentController, subscribeContentController, loadContentJson } from "../utils/contentJson";
import { getServiceWorker } from '../utils/browserSafety.js';
import { loadErrorMessage } from "../utils/loadError";
import { MODULES } from "../data/modules";
import { cardSearchPage, normalizeCardSearch, prepareCardSearch } from "../utils/cardSearch";

const urls = import.meta.glob("../data/card-search/*.json", {
    eager: true,
    import: "default",
    query: "?url&no-inline",
});
const availableModules = MODULES.filter((module) => module.available);

async function loadIndex(language, signal) {
    const url = urls[`../data/card-search/${language}.json`];
    if (!url) throw new Error("Índice no disponible");
    const { data, version } = await loadContentJson(url, { signal });
    return { index: prepareCardSearch(data, availableModules), version };
}

export default function CardSearch({ targetLang, query, page, onQuery, onPage, onSelectModule }) {
    const [loaded, setLoaded] = useState(null);
    const [attempt, setAttempt] = useState(0);
    const [opening, setOpening] = useState(null);
    const pendingCard = useRef(null);
    const [openError, setOpenError] = useState("");
    const controller = useSyncExternalStore(subscribeContentController, getContentController);
    const readyToSearch = normalizeCardSearch(query).length >= 2;
    const status = loaded?.language === targetLang && loaded?.attempt === attempt && loaded?.controller === controller ? loaded : null;
    const index = status?.index;

    useEffect(() => {
        if (!readyToSearch) return;
        const abort = new AbortController();
        loadIndex(targetLang, abort.signal).then(
            (result) => { if (!abort.signal.aborted) setLoaded({ language: targetLang, attempt, controller, ...result }); },
            (error) => { if (!abort.signal.aborted) setLoaded({ language: targetLang, attempt, controller, error: loadErrorMessage("la búsqueda", error) }); },
        );
        return () => abort.abort();
    }, [targetLang, readyToSearch, attempt, controller]);

    // An explicit removal invalidates any loaded search index, but never a study session.
    // A completed download also recovers a search that previously failed offline.
    useEffect(() => {
        const changed = event => {
            const message = event.data;
            if (event.source !== controller || message?.type !== "FLUENTIA_CONTENT_CHANGED" || message.phase !== "finished") return;
            const removed = message.operation === "FLUENTIA_CONTENT_DELETE" && ["not-downloaded", "error"].includes(message.resultState);
            const downloaded = message.operation === "FLUENTIA_CONTENT_START" && message.resultState === "ready";
            if (removed) {
                pendingCard.current?.abort();
                pendingCard.current = null;
                setOpening(null);
                setOpenError("");
            }
            if (removed || (downloaded && !index)) setAttempt(value => value + 1);
        };
        const worker = getServiceWorker();
        worker?.addEventListener("message", changed);
        return () => worker?.removeEventListener("message", changed);
    }, [controller, index]);

    // Leaving this search or changing languages discards pending navigation.
    useEffect(() => () => pendingCard.current?.abort(), [targetLang, controller]);

    const results = useMemo(
        () => index && cardSearchPage({ index, query, page }),
        [index, query, page],
    );

    function discardPendingCard() {
        pendingCard.current?.abort();
        pendingCard.current = null;
        setOpening(null);
        setOpenError("");
    }

    function changeQuery(value) {
        discardPendingCard();
        onQuery(value);
    }

    function changePage(value) {
        discardPendingCard();
        onPage(value);
    }

    async function openCard(result) {
        if (pendingCard.current) return;
        const controller = new AbortController();
        pendingCard.current = controller;
        setOpening(result);
        setOpenError("");
        try {
            await onSelectModule(result.module, "study", result.id, controller.signal, status?.version);
        } catch (error) {
            if (!controller.signal.aborted) {
                setOpenError(loadErrorMessage("la tarjeta", error));
                if (error?.contentError === "incompatible") setAttempt(value => value + 1);
            }
        } finally {
            if (pendingCard.current === controller) {
                pendingCard.current = null;
                setOpening(null);
            }
        }
    }

    return (
        <section aria-labelledby="home-card-search-label">
            <div className="home-search">
                <label id="home-card-search-label" htmlFor="home-card-search">Buscar palabras y frases</label>
                <div className="home-search-row">
                    <input
                        id="home-card-search"
                        type="search"
                        value={query}
                        maxLength={160}
                        placeholder="Hola, café, hasta mañana…"
                        aria-describedby="home-card-search-hint"
                        onChange={(event) => changeQuery(event.target.value)}
                    />
                    {query && (
                        <button className="secondary-btn home-card-search-clear" type="button" onClick={() => changeQuery("")}>
                            Limpiar
                        </button>
                    )}
                </div>
                <p id="home-card-search-hint" className="home-muted">
                    Busca en todos los mazos, en español o en el idioma que seleccionaste. No necesitas escribir tildes.
                </p>
            </div>
            {!readyToSearch && query.trim() && (
                <p className="home-muted">Escribe al menos dos caracteres para buscar.</p>
            )}
            {openError && <p role="alert" className="home-empty">{openError}</p>}
            {readyToSearch && status?.error && (
                <div className="home-empty">
                    <p role="alert">{status.error}</p>
                    <button className="secondary-btn" type="button" onClick={() => setAttempt(attempt + 1)}>
                        Reintentar
                    </button>
                </div>
            )}
            {readyToSearch && !status && <p role="status" className="home-muted">Cargando búsqueda…</p>}
            {readyToSearch && results && (
                <>
                    <p role="status" className="home-muted">
                        {results.count === 0 ? "No encontramos tarjetas. Prueba con menos palabras o con otro término."
                            : `${results.count} ${results.count === 1 ? "tarjeta encontrada" : "tarjetas encontradas"}`}
                    </p>
                    <div className="home-topics">
                        {results.rows.map((result) => (
                            <article key={JSON.stringify([result.module.id, result.id])} className="home-topic">
                                <div className="home-topic-copy">
                                    <p className="home-topic-meta">{result.module.level} · {result.module.title}</p>
                                    <h4>{result.spanish}</h4>
                                    <p className="home-card-translation" lang={targetLang}>{result.translation}</p>
                                    {result.showExample && (
                                        <p className="home-muted home-card-search-example">
                                            <span>Ejemplo: </span>
                                            <span lang={targetLang}>{result.exampleTranslation}</span>
                                            <span> ({result.exampleSpanish})</span>
                                        </p>
                                    )}
                                </div>
                                <button
                                    className="secondary-btn home-open-card"
                                    type="button"
                                    aria-label={`Abrir tarjeta: ${result.spanish}, ${result.module.title}`}
                                    disabled={opening !== null}
                                    onClick={() => openCard(result)}
                                >
                                    {opening === result ? "Abriendo…" : "Abrir tarjeta"}
                                </button>
                            </article>
                        ))}
                    </div>
                    {results.pages > 1 && (
                        <nav className="home-pagination" aria-label="Páginas de tarjetas">
                            <button className="secondary-btn" type="button" disabled={results.current <= 1}
                                onClick={() => changePage(results.current - 1)}>Anterior</button>
                            <span className="home-page-indicator" aria-live="polite">{results.current} / {results.pages}</span>
                            <button className="secondary-btn" type="button" disabled={results.current >= results.pages}
                                onClick={() => changePage(results.current + 1)}>Siguiente</button>
                        </nav>
                    )}
                </>
            )}
        </section>
    );
}
