import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { buildHandsFreeSequence, DEFAULT_RECALL_SECONDS } from '../utils/handsFreeSequence.js';
import { createHandsFreeSession } from '../utils/handsFreeSession.js';
import { buildLearningPlan, orderLearningCards } from '../utils/learningSelection.js';
import { useLearningProgress } from '../utils/useLearningProgress.js';
import { newSessionId } from '../utils/learningProgress.js';
import { readReviews, markedCardIds } from '../utils/reviewMarks.js';
import { readCheckpoint, startCheckpoint, claimCheckpoint, finishCheckpoint } from '../utils/learningStorage.js';
import { createCheckpointWriter } from '../utils/handsFreeCheckpoint.js';
import { filterCardsByNumberRange, isNumbersModule } from '../utils/numberRanges.js';
import NumberRangeFilter from './NumberRangeFilter';

const defaults = { minutes: 10, recallSeconds: DEFAULT_RECALL_SECONDS, betweenSeconds: 2, includeExamples: false, range: 'all' };
const bound = (value, min, max, fallback) => Number.isFinite(value)
    ? Math.max(min, Math.min(max, Math.round(value))) : fallback;
function normalizeSettings(settings) {
    return { ...settings,
        minutes: bound(settings.minutes, 1, 60, 10),
        recallSeconds: bound(settings.recallSeconds, 0, 60, DEFAULT_RECALL_SECONDS),
        betweenSeconds: bound(settings.betweenSeconds, 0, 60, 2)
    };
}
const timeLabel = ms => {
    const seconds = Math.max(0, Math.ceil(ms / 1000));
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
};

export default function HandsFreeMode({ moduleData, targetLang, onBack, onStudy }) {
    const [settings, setSettings] = useState(defaults);
    const [kind, setKind] = useState('vocabulary');
    const [state, setState] = useState({ status: 'ready', index: 0, total: 0, round: 1, deadline: 0 });
    const [clock, setClock] = useState(() => Date.now());
    const [recovery, setRecovery] = useState(null);
    const [recovering, setRecovering] = useState(false);
    const [checkpointStatus, setCheckpointStatus] = useState('empty');
    const [notice, setNotice] = useState(null);
    const [screenLock, setScreenLock] = useState(false);
    const session = useRef(null);
    const writerRef = useRef(null);
    const mounted = useRef(false);
    const readGeneration = useRef(0);
    const moduleId = moduleData.moduleId;
    const scope = useMemo(() => ({ moduleId, targetLang, mode: 'hands-free' }), [moduleId, targetLang]);
    const learning = useLearningProgress(moduleId, targetLang, 'recall');
    const [reviews, setReviews] = useState(readReviews);

    useEffect(() => {
        mounted.current = true;
        const controller = createHandsFreeSession(undefined, next => {
            if (!mounted.current) return;
            setState(next);
            setClock(Date.now());
            if (next.status === 'finished') writerRef.current?.finish();
        });
        session.current = controller;
        const generation = ++readGeneration.current;
        void readCheckpoint(scope).then(result => {
            if (!mounted.current || generation !== readGeneration.current) return;
            if (result.status === 'ok') setRecovery({ record: result.record, prepared: false });
            else if (result.status === 'expired') void finishCheckpoint(scope, result.sessionId);
            else if (result.status !== 'empty') setCheckpointStatus(result.status);
        });
        const onVisibility = () => { if (document.hidden) controller.pause(); };
        const onPageHide = () => controller.pause();
        const onFocus = () => setReviews(readReviews());
        document.addEventListener('visibilitychange', onVisibility);
        window.addEventListener('pagehide', onPageHide);
        window.addEventListener('focus', onFocus);
        return () => {
            document.removeEventListener('visibilitychange', onVisibility);
            window.removeEventListener('pagehide', onPageHide);
            window.removeEventListener('focus', onFocus);
            mounted.current = false;
            controller.stop();
            session.current = null;
        };
    }, [scope]);

    // Wake Lock is optional: never make audio depend on it or request it while paused.
    useEffect(() => {
        if (state.status !== 'playing' || document.hidden) return;
        let cancelled = false, sentinel;
        const release = lock => { if (lock && !lock.released) void lock.release().catch(() => {}); };
        const cleanup = () => {
            if (cancelled) return;
            cancelled = true;
            release(sentinel);
        };
        const onVisibility = () => { if (document.hidden) cleanup(); };
        document.addEventListener('visibilitychange', onVisibility);
        window.addEventListener('pagehide', cleanup);
        void Promise.resolve().then(() => {
            if (cancelled) return null;
            setScreenLock(false);
            return navigator.wakeLock.request('screen');
        }).then(lock => {
            if (!lock) return;
            if (cancelled || document.hidden) { release(lock); return; }
            sentinel = lock;
            lock.addEventListener('release', () => { if (!cancelled) setScreenLock(false); }, { once: true });
            setScreenLock(!lock.released);
        }).catch(() => { if (!cancelled) setScreenLock(false); });
        return () => {
            document.removeEventListener('visibilitychange', onVisibility);
            window.removeEventListener('pagehide', cleanup);
            cleanup();
        };
    }, [state.status]);

    const active = ['playing', 'paused'].includes(state.status);
    const timed = active || Boolean(recovery);
    const durationMs = settings.minutes * 60000;
    const remainingMs = active ? Math.max(0, Math.min(durationMs, state.deadline - clock)) : 0;
    const elapsedMs = active ? durationMs - remainingMs : 0;
    useEffect(() => {
        if (!timed) return;
        const timer = window.setInterval(() => setClock(Date.now()), 1000);
        return () => window.clearInterval(timer);
    }, [timed]);

    const updateSetting = (key, value) => setSettings(previous => ({ ...previous, [key]: value }));
    const planFor = useCallback((range, marks, now) => buildLearningPlan(filterCardsByNumberRange(moduleData, range), {
        moduleId, targetLang, snapshot: learning.snapshot, markedIds: markedCardIds(marks, moduleData, targetLang),
        recognitionTieBreak: true, now
    }), [moduleData, moduleId, targetLang, learning.snapshot]);
    const plan = useMemo(() => planFor(settings.range, reviews, learning.now), [planFor, settings.range, reviews, learning.now]);
    const { counts } = plan;

    function compatibleCards(record, now) {
        const current = planFor(record.settings.range ?? 'all', readReviews(), now);
        const cards = orderLearningCards(current, record.kind);
        const byId = new Map(cards.map(card => [card.id, card]));
        const ordered = record.cardIds ? record.cardIds.map(id => byId.get(id)).filter(Boolean) : cards;
        return ordered.some(card => card.id === record.nextCardId) ? ordered : [];
    }

    function launch(record, cards, saved) {
        readGeneration.current++;
        setRecovery(null);
        setClock(Date.now());
        setCheckpointStatus('saving');
        const writer = createCheckpointWriter(scope, record, saved, (status, lostOwnership) => {
            if (!mounted.current || writerRef.current !== writer) return;
            setCheckpointStatus(status);
            if (lostOwnership) {
                setNotice('Otra sesión sustituyó esta sesión. Se detuvo el audio.');
                session.current?.stop();
            }
        });
        writerRef.current = writer;
        session.current?.start(buildHandsFreeSequence(cards, targetLang, record.settings), record.settings.minutes, {
            repeat: true, deadline: record.deadline, round: record.round, nextCardId: record.nextCardId,
            roundPauseMs: record.settings.betweenSeconds * 1000,
            onBoundary: writer.advance
        });
    }

    function start() {
        const now = Date.now();
        const config = normalizeSettings(settings);
        const current = planFor(config.range, readReviews(), now);
        const cards = orderLearningCards(current, kind);
        setSettings(config);
        if (!cards.length) { setNotice('No hay tarjetas válidas en este rango. Usa Flashcards.'); return; }
        setNotice(current.counts.unavailable ? 'Selección con historial no disponible o parcial.'
            : kind === 'review' && current.counts.review === 0 ? 'No hay repaso pendiente; se incluye repaso libre.' : null);
        const record = { ...scope, sessionId: newSessionId(), kind, settings: config,
            deadline: now + config.minutes * 60000, updatedAt: now, round: 1,
            cardIds: cards.map(card => card.id), nextCardId: cards[0].id };
        launch(record, cards, startCheckpoint(record));
    }

    async function prepareRecovery() {
        if (!recovery || recovering) return;
        const original = recovery.record;
        const now = Date.now();
        if (now >= original.deadline) {
            setRecovery(null);
            void finishCheckpoint(scope, original.sessionId);
            setNotice('El plazo de esa sesión ya terminó.');
            return;
        }
        if (now < original.updatedAt) {
            setNotice('Comprueba la hora del dispositivo antes de recuperar la sesión.');
            return;
        }
        if (!compatibleCards(original, now).length) {
            setNotice('La tarjeta pendiente ya no está disponible. Inicia otra sesión.');
            return;
        }
        const generation = ++readGeneration.current;
        setRecovering(true);
        const sessionId = newSessionId();
        const result = await claimCheckpoint(scope, original, sessionId, now);
        if (!mounted.current || generation !== readGeneration.current) return;
        setRecovering(false);
        if (!['saved', 'unavailable'].includes(result.status)) {
            setRecovery(null);
            setNotice('La sesión cambió, venció o no está disponible. Inicia otra sesión.');
            return;
        }
        const record = result.record ?? { ...original, sessionId, updatedAt: now };
        setSettings({ ...defaults, ...record.settings });
        setKind(record.kind);
        setRecovery({ record, prepared: true, persisted: result.status === 'saved', sourceSessionId: original.sessionId });
        setNotice('Sesión preparada. Pulsa continuar para iniciar el audio.');
    }

    function continueRecovery() {
        if (!recovery?.prepared) return;
        const { record, persisted } = recovery;
        const now = Date.now();
        if (now >= record.deadline || now < record.updatedAt) {
            setRecovery(null);
            if (now >= record.deadline && persisted) void finishCheckpoint(scope, record.sessionId);
            setNotice('El plazo original venció o cambió la hora del dispositivo.');
            return;
        }
        const cards = compatibleCards(record, now);
        if (!cards.length) { setNotice('La tarjeta pendiente ya no está disponible. Inicia otra sesión.'); return; }
        setNotice(null);
        // Keep the audio gesture synchronous; asynchronously revalidate the claim
        // made during preparation, and stop if another tab has since replaced it.
        const saved = persisted ? readCheckpoint(scope).then(result => {
            if (result.status === 'ok') return { status: result.record.sessionId === record.sessionId ? 'saved' : 'superseded' };
            return { status: result.status === 'empty' ? 'superseded' : result.status };
        }) : Promise.resolve({ status: 'unavailable' });
        launch(record, cards, saved);
    }

    function discardRecovery() {
        if (!recovery) return;
        const record = recovery.record;
        readGeneration.current++;
        setRecovery(null);
        void finishCheckpoint(scope, recovery.prepared && !recovery.persisted ? recovery.sourceSessionId : record.sessionId).then(result => {
            if (mounted.current && !['saved', 'superseded'].includes(result.status)) setCheckpointStatus(result.status);
        });
    }

    return (
        <main className="view hands-free-view">
            <div className="hands-free-actions">
                <button type="button" className="pill-btn" onClick={onBack}>Volver</button>
                <button type="button" className="pill-btn" onClick={onStudy}>Ir a Flashcards</button>
            </div>
            <div className="hands-free-intro">
                <h2>Manos libres</h2>
                {!active && <p>Escucha, recuerda y repite por rondas. Al ocultar la app, la sesión se pausa hasta que pulses Continuar.</p>}
            </div>
            {recovery && !active && (
                <section className="card hands-free-recovery" aria-label="Recuperar sesión">
                    <p>Hay una sesión anterior. Su plazo original no se reinicia.</p>
                    <p>Ronda {recovery.record.round} · tiempo restante: {timeLabel(recovery.record.deadline - clock)}</p>
                    <div className="hands-free-actions">
                        <button type="button" className="pill-btn" disabled={recovering}
                            onClick={recovery.prepared ? continueRecovery : prepareRecovery}>
                            {recovery.prepared ? 'Continuar sesión recuperada' : 'Recuperar sesión'}
                        </button>
                        <button type="button" className="pill-btn" disabled={recovering} onClick={discardRecovery}>Descartar sesión</button>
                    </div>
                </section>
            )}
            {!active && <fieldset disabled={recovering || recovery?.prepared === true}>
                <legend>Configurar sesión</legend>
                <label>Tipo de sesión
                    <select className="pill-btn" value={kind} onChange={e => setKind(e.target.value)}>
                        <option value="vocabulary">Vocabulario</option>
                        <option value="review">Repaso prioritario</option>
                    </select>
                </label>
                {isNumbersModule(moduleData) && <NumberRangeFilter value={settings.range} onChange={value => updateSetting('range', value)} />}
                <label>Duración máxima (minutos)
                    <input type="number" min="1" max="60" value={Number.isFinite(settings.minutes) ? settings.minutes : ''}
                        onChange={e => updateSetting('minutes', e.target.valueAsNumber)} />
                </label>
                <label>Pausa para recordar (segundos)
                    <input type="number" min="0" max="60" value={Number.isFinite(settings.recallSeconds) ? settings.recallSeconds : ''}
                        onChange={e => updateSetting('recallSeconds', e.target.valueAsNumber)} />
                </label>
                <label>Pausa entre tarjetas (segundos)
                    <input type="number" min="0" max="60" value={Number.isFinite(settings.betweenSeconds) ? settings.betweenSeconds : ''}
                        onChange={e => updateSetting('betweenSeconds', e.target.valueAsNumber)} />
                </label>
                <label className="hands-free-examples"><input type="checkbox" checked={settings.includeExamples}
                    onChange={e => updateSetting('includeExamples', e.target.checked)} /> Incluir ejemplos</label>
            </fieldset>}
            {!active && <p className="hint">Tarjetas disponibles: {plan.entries.length} · {learning.snapshot.status === 'ok'
                ? `${counts.unassessed} sin evaluar · ${counts.due} pendientes · ${counts.marked} marcadas` : 'Historial no disponible o en consulta'}{learning.snapshot.status === 'ok' && counts.unavailable > 0 ? ` · ${counts.unavailable} sin historial` : ''}</p>}
            {notice && <p className="hint" role="status">{notice}</p>}
            {plan.clockSkew && <p className="hint" role="status">Hay resultados con fecha futura. Comprueba la hora del dispositivo.</p>}
            {!['empty', 'saving', 'saved', 'finished'].includes(checkpointStatus) &&
                <p className="hint" role="status">No se pudo conservar o recuperar el checkpoint. El estudio puede continuar sin guardarlo.</p>}
            <section className="hands-free-session" aria-label="Estado de sesión">
                <p className={`hands-free-status ${state.status}`} role="status">
                    {{ ready: 'Lista para iniciar', playing: 'Reproduciendo', paused: 'En pausa',
                        finished: 'Sesión terminada', error: 'No se pudo continuar el audio' }[state.status]}
                </p>
                {active && <>
                    <div className="hands-free-metrics">
                        <div><span>Tiempo restante</span><strong>{timeLabel(remainingMs)}</strong></div>
                        <div><span>Ronda</span><strong>{state.round}</strong></div>
                    </div>
                    <div className="hands-free-progress">
                        <p>Avance del tiempo <strong>{Math.floor(elapsedMs / durationMs * 100)}%</strong></p>
                        <progress aria-label="Avance del tiempo de sesión" value={elapsedMs} max={durationMs} />
                        <p>Segmentos de la ronda <strong>{state.index} de {state.total}</strong></p>
                        <progress aria-label="Avance de la ronda" value={state.index} max={Math.max(1, state.total)} />
                    </div>
                    <p className="hands-free-summary">{kind === 'review' ? 'Repaso prioritario' : 'Vocabulario'} · {settings.minutes} min · {settings.recallSeconds} s para recordar · {settings.betweenSeconds} s entre tarjetas{settings.includeExamples ? ' · Con ejemplos' : ''}</p>
                </>}
                {state.status === 'playing' && <p className="hands-free-summary">{screenLock ? 'Pantalla encendida mientras el dispositivo lo permita.' : 'Mantén la pantalla encendida si el dispositivo no lo permite automáticamente.'}</p>}
                {state.status === 'error' && <p className="hands-free-summary">Comprueba las voces locales o vuelve al estudio textual. Puedes recuperar un checkpoint guardado al volver a abrir el modo.</p>}
                <div className="hands-free-session-actions">
                    {!active && <button type="button" className="pill-btn hands-free-primary" disabled={recovering || recovery?.prepared === true}
                        onClick={start}>Iniciar</button>}
                    {state.status === 'playing' && <button type="button" className="pill-btn hands-free-primary" onClick={() => session.current?.pause()}>Pausar</button>}
                    {state.status === 'paused' && <button type="button" className="pill-btn hands-free-primary" onClick={() => session.current?.resume()}>Continuar</button>}
                    {active && <button type="button" className="pill-btn hands-free-stop" onClick={() => session.current?.stop()}>Detener</button>}
                </div>
            </section>
        </main>
    );
}
