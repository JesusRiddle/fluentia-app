import optionalMissingImages from '../data/optionalMissingImages.json';
import { ttsEngine, TTS_LOCALES as ttsVoices } from '../utils/ttsEngine';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import NumberRangeFilter from './NumberRangeFilter';
import { useLearningProgress } from '../utils/useLearningProgress.js';
import { isId } from '../utils/learningProgress.js';
import { buildLearningPlan, orderLearningCards } from '../utils/learningSelection.js';
import { REVIEW_STORAGE_KEY, readReviews, reviewModuleKey, markedCardIds } from '../utils/reviewMarks.js';
import { filterCardsByNumberRange, isNumbersModule } from '../utils/numberRanges';

const missingImages = new Set(optionalMissingImages);

export default function StudyMode({ moduleData, targetLang, onBack, autoPlay, initialIndex = 0 }) {
    const learning = useLearningProgress(moduleData?.moduleId, targetLang, 'recall');
    const [currentIndex, setCurrentIndex] = useState(initialIndex);
    const [isFlipped, setIsFlipped] = useState(false);
    const [speechRate, setSpeechRate] = useState(1.0);
    const [range, setRange] = useState('all');
    const [reviewOnly, setReviewOnly] = useState(false);
    const [selection, setSelection] = useState(null);
    const [reviews, setReviews] = useState(() => readReviews() ?? {});
    const localReviewsOnly = useRef(false);
    const originalIndexRef = useRef(initialIndex);
    const audioTimeoutRef = useRef(null);
    const [owner] = useState(() => Symbol('study'));
    const speech = useSyncExternalStore(ttsEngine.subscribe, ttsEngine.getState);
    const isSpeaking = speech.owner === owner && ['starting', 'speaking', 'paused'].includes(speech.status);
    const isPaused = speech.owner === owner && speech.status === 'paused';
    const [source, setAudioSource] = useState(null);
    const audioSource = isSpeaking ? source : null;
    // Gestos táctiles: el deslizamiento navega; un toque sigue volteando.
    const touchStartRef = useRef(null);
    const ignoreFlipUntilRef = useRef(0);


    useEffect(() => () => {
        window.clearTimeout(audioTimeoutRef.current);
        ttsEngine.cancel(owner);
    }, [owner]);

    if (!moduleData || !moduleData.cards) return null;

    const moduleKey = reviewModuleKey(moduleData, targetLang);
    const markedSet = markedCardIds(reviews, moduleData, targetLang);
    const allCards = filterCardsByNumberRange(moduleData, range);
    const scopedCards = reviewOnly
        ? allCards.filter(card => markedSet.has(String(card.id)))
        : allCards;
    const plan = buildLearningPlan(scopedCards, {
        moduleId: moduleData.moduleId, targetLang, snapshot: learning.snapshot,
        markedIds: markedSet, now: learning.now
    });
    const { counts } = plan;
    const cardsById = selection ? new Map(scopedCards.map(card => [card.id, card])) : null;
    const cards = selection ? selection.ids.map(id => cardsById.get(id)).filter(Boolean) : scopedCards;
    const totalCards = cards.length;
    const currentCard = cards[currentIndex];
    const assessment = learning.attempts.get(currentCard?.id);
    const currentEntry = plan.entries.find(entry => entry.card.id === currentCard?.id);
    const canAssess = Boolean(isId(moduleData.moduleId) && isId(currentCard?.id) &&
        typeof currentCard.es === 'string' && currentCard.es.trim() &&
        typeof currentCard.translations?.[targetLang] === 'string' && currentCard.translations[targetLang].trim());
    const example = currentCard?.examples?.[targetLang];
    const hasExample = Boolean(currentCard?.translations?.[targetLang]?.trim() &&
        typeof example?.text === 'string' && example.text.trim() &&
        typeof example?.es === 'string' && example.es.trim());
    const progressPct = totalCards > 1
        ? Math.round((currentIndex / (totalCards - 1)) * 100)
        : totalCards === 1 ? 100 : 0;
    const isMarked = currentCard ? markedSet.has(String(currentCard.id)) : false;
    const markedInRange = allCards.filter(card => markedSet.has(String(card.id))).length;


    const cancelAudio = () => {
        window.clearTimeout(audioTimeoutRef.current);
        ttsEngine.cancel(owner);
        setAudioSource(null);
    };


    const changeLearningOrder = kind => {
        cancelAudio();
        setIsFlipped(false);
        setCurrentIndex(0);
        if (kind === 'catalog') {
            setSelection(null);
            return;
        }
        const notice = counts.unavailable
            ? (counts.unavailable === plan.entries.length ? 'Ordenado sin historial disponible.' : 'Ordenado con historial parcial.')
            : kind === 'review' && counts.review === 0
                ? 'No hay repaso pendiente en los datos disponibles; se incluye repaso libre.' : null;
        setSelection({ kind, ids: orderLearningCards(plan, kind).map(card => card.id), notice });
    };

    const changeRange = newRange => {
        cancelAudio();
        setSelection(null);
        setIsFlipped(false);
        setCurrentIndex(0);
        originalIndexRef.current = 0;
        setReviewOnly(false);
        setRange(newRange);
    };

    const toggleReviewOnly = () => {
        cancelAudio();
        setSelection(null);
        setIsFlipped(false);
        if (reviewOnly) {
            setReviewOnly(false);
            setCurrentIndex(Math.min(originalIndexRef.current, Math.max(0, allCards.length - 1)));
        } else {
            originalIndexRef.current = Math.max(0, allCards.findIndex(card => card.id === currentCard?.id));
            const markedIndex = allCards
                .filter(card => markedSet.has(String(card.id)))
                .findIndex(card => card.id === currentCard?.id);
            setCurrentIndex(Math.max(0, markedIndex));
            setReviewOnly(true);
        }
    };

    const toggleCurrentMark = event => {
        event.stopPropagation();
        if (!currentCard) return;
        const id = String(currentCard.id);
        // Merge the latest persisted marks only on explicit changes; mounting never writes.
        const previous = (localReviewsOnly.current ? null : readReviews()) ?? reviews;
        const latest = Array.isArray(previous[moduleKey]) ? previous[moduleKey].map(String) : [];
        const nextMarked = isMarked ? latest.filter(existingId => existingId !== id) : [...new Set([...latest, id])];
        const next = { ...previous, [moduleKey]: nextMarked };
        setReviews(next);
        try { localStorage.setItem(REVIEW_STORAGE_KEY, JSON.stringify(next)); }
        catch { localReviewsOnly.current = true; }

        if (reviewOnly && isMarked) {
            cancelAudio();
            setIsFlipped(false);
            // Reconcile the filtered view with the merged marks, not the old tab snapshot.
            const marked = new Set(nextMarked);
            const remaining = cards.filter(card => marked.has(String(card.id)));
            if (remaining.length) {
                setCurrentIndex(Math.min(currentIndex, remaining.length - 1));
            } else {
                setSelection(null);
                const remainingInRange = allCards.some(card => marked.has(String(card.id)));
                setReviewOnly(remainingInRange);
                setCurrentIndex(remainingInRange ? 0 : Math.min(originalIndexRef.current, Math.max(0, allCards.length - 1)));
            }
        }
    };

    const playAudio = (source = 'word') => {
        const text = source === 'example'
            ? (hasExample ? example.text : null)
            : currentCard?.translations?.[targetLang];
        if (!text) return;
        cancelAudio();
        setAudioSource(source);
        ttsEngine.speak({ owner, text, locale: ttsVoices[targetLang], rate: speechRate });
    };

    const toggleAudio = (source = 'word') => {
        if (audioSource !== source || !isSpeaking) playAudio(source);
        else if (isPaused) ttsEngine.resume(owner);
        else if (speech.status === 'starting') cancelAudio();
        else ttsEngine.pause(owner);
    };

    const handleFlip = event => {
        // El navegador puede emitir un click después de terminar un swipe táctil.
        if (event.timeStamp < ignoreFlipUntilRef.current) return;
        const next = !isFlipped;
        cancelAudio();
        setIsFlipped(next);
        if (next && autoPlay) {
            audioTimeoutRef.current = window.setTimeout(() => playAudio('word'), 150);
        }
    };
    const changeCard = newIndex => {
        if (newIndex < 0 || newIndex >= totalCards) return;
        cancelAudio();
        setIsFlipped(false);
        setCurrentIndex(newIndex);
    };

    const handleTouchStart = event => {
        if (event.touches.length !== 1 ||
            event.target.closest('button, a, input, select, textarea')) {
            touchStartRef.current = null;
            return;
        }

        const touch = event.touches[0];
        touchStartRef.current = { x: touch.clientX, y: touch.clientY };
    };

    const handleTouchEnd = event => {
        const start = touchStartRef.current;
        touchStartRef.current = null;
        if (!start || event.changedTouches.length !== 1) return;

        const touch = event.changedTouches[0];
        const deltaX = touch.clientX - start.x;
        const deltaY = touch.clientY - start.y;

        // Exige un gesto horizontal claro para no interferir con el scroll.
        if (Math.abs(deltaX) < 60 || Math.abs(deltaX) < Math.abs(deltaY) * 1.3) return;

        // Bloquea el click sintético que voltearía la nueva tarjeta.
        ignoreFlipUntilRef.current = event.timeStamp + 450;
        changeCard(currentIndex + (deltaX < 0 ? 1 : -1));
    };

    return (
        <main className="view learning-navigation-view">
            <div className="progress-top study-controls">
                <div className="study-range-group">
                    {isNumbersModule(moduleData) && <NumberRangeFilter value={range} onChange={changeRange} />}
                    <span className="progress-count">{totalCards ? currentIndex + 1 : 0} / {totalCards}</span>
                </div>
                <button className="pill-btn" onClick={onBack}>← Regresar</button>
            </div>

            <div className="progress-track-wrap">
                <input
                    type="range"
                    className="progress-track"
                    min="0"
                    max={Math.max(0, totalCards - 1)}
                    value={Math.min(currentIndex, Math.max(0, totalCards - 1))}
                    onChange={event => changeCard(Number(event.target.value))}
                    disabled={totalCards <= 1}
                    style={{ '--fill': `${progressPct}%` }}
                    aria-label="Navegar entre tarjetas"
                />
            </div>
            <p className="progress-percent">Posición: {progressPct}%</p>

            <div className="hero" style={{ padding: '0 0 15px 0' }}>
                <div className="hero-text">
                    <p className="hero-kicker">NIVEL {moduleData.level || 'A1'}</p>
                    <h2 className="hero-title" style={{ fontSize: '2.2rem' }}>
                        <span>{(moduleData.displayTitle ?? moduleData.module)?.toUpperCase()}</span>
                    </h2>
                    <p className="hero-sub">
                        {reviewOnly ? 'Para repasar · ' : 'Tarjeta '}
                        {totalCards ? currentIndex + 1 : 0} / {totalCards}
                    </p>
                </div>
            </div>

            <div className="review-toolbar">
                <span className="review-counter">★ {markedInRange} para repasar</span>
                <label className="review-filter">
                    <input
                        type="checkbox"
                        checked={reviewOnly}
                        onChange={toggleReviewOnly}
                    />
                    <span>Solo para repasar</span>
                </label>
            </div>

            <section className="learning-selection" aria-label="Evocación y selección de tarjetas">
                {learning.snapshot.status === 'loading' ? <p className="hint">Consultando historial…</p>
                    : learning.snapshot.status === 'ok' ? (
                        <p className="hint">
                            Evocación: {counts.unassessed} sin evaluar · {counts.due} pendientes · {counts.scheduled} programadas
                            {counts.unavailable > 0 && ` · ${counts.unavailable} sin historial disponible`}
                        </p>
                    ) : <p className="hint">Evocación: historial no disponible</p>}
                <div className="learning-order" role="group" aria-label="Orden de tarjetas">
                    {[['catalog', 'Orden del mazo'], ['vocabulary', 'Vocabulario'], ['review', 'Repaso prioritario']].map(([kind, label]) => (
                        <button key={kind} type="button" className="pill-btn"
                            aria-pressed={(selection?.kind ?? 'catalog') === kind}
                            onClick={() => changeLearningOrder(kind)}>{label}</button>
                    ))}
                </div>
                {selection?.notice && <p className="hint" role="status">{selection.notice}</p>}
                {plan.clockSkew && <p className="hint" role="status">Hay resultados con fecha futura. Comprueba la hora del dispositivo.</p>}
            </section>

            {learning.warning && <p className="hint" role="status">{learning.warning}</p>}
            {currentEntry && learning.snapshot.status !== 'loading' && (
                <p className="hint learning-card-status">
                    {currentEntry.status === 'unassessed' ? 'Sin evaluar' :
                        currentEntry.status === 'due' ? 'Repaso pendiente' :
                        currentEntry.status === 'scheduled' ? `Próxima revisión: ${new Date(currentEntry.record.dueAt).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' })}` :
                        'Historial no disponible para esta tarjeta'}
                </p>
            )}

            {!currentCard ? (
                <div className="review-empty card">
                    <p>{reviewOnly
                        ? 'Todavía no tienes tarjetas marcadas en este módulo o rango.'
                        : 'No hay tarjetas en este rango. Elige otro para continuar.'}</p>
                    {reviewOnly && (
                        <button className="pill-btn" onClick={toggleReviewOnly}>
                            Mostrar todas las tarjetas
                        </button>
                    )}
                </div>
            ) : (
                <>
                    <div className="review-card-shell">
                        <div
                            className="flashcard-container"
                            tabIndex={0}
                            aria-label="Voltear tarjeta"
                            onKeyDown={event => {
                                if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) {
                                    event.preventDefault();
                                    handleFlip(event);
                                }
                            }}
                            onClick={handleFlip}
                            onTouchStart={handleTouchStart}
                            onTouchEnd={handleTouchEnd}
                            onTouchCancel={() => { touchStartRef.current = null; }}
                            style={{ touchAction: 'pan-y' }}
                        >
                            <div key={currentCard.id} className={`flashcard-inner ${isFlipped ? 'is-flipped' : ''}`}>
                                <div className="flashcard-front card" aria-hidden={isFlipped}>
                                    {currentCard.image_url && !missingImages.has(currentCard.image_url) && (
                                        <img
                                            key={`img-${currentCard.id}`}
                                            src={currentCard.image_url}
                                            alt={currentCard.es}
                                            onError={event => { event.currentTarget.style.display = 'none'; }}
                                            style={{ maxHeight: '140px', borderRadius: '12px', marginBottom: '15px', objectFit: 'cover', width: '100%' }}
                                        />
                                    )}
                                    {currentCard.hex && (!currentCard.image_url || missingImages.has(currentCard.image_url)) && (
                                        <div style={{ height: '140px', width: '100%', borderRadius: '12px', marginBottom: '15px', border: '2px solid var(--border)', backgroundColor: currentCard.hex }} />
                                    )}
                                    <h2 style={{ fontSize: '2.2rem', fontWeight: 800, color: 'var(--text)' }}>{currentCard.es}</h2>

                                    {currentCard.notes?.es && (
                                        <p className="flashcard-note">
                                            {currentCard.notes.es}
                                        </p>
                                    )}
                                    <p className="hint flip-hint">Intenta recordar y toca para voltear</p>
                                </div>

                                <div className="flashcard-back card" aria-hidden={!isFlipped}>

                                    <div className="flashcard-back-content">
                                        <h2
                                            style={{
                                                fontSize: '2.2rem',
                                                fontWeight: 800,
                                                color: 'var(--primary)'
                                            }}
                                        >
                                            {currentCard.translations?.[targetLang]}
                                        </h2>

                                        {currentCard.notes?.[targetLang] && (
                                            <p className="flashcard-note">
                                                {currentCard.notes[targetLang]}
                                            </p>
                                        )}
                                    </div>

                                    <div className="flashcard-audio-footer">
                                        <button
                                            type="button"
                                            className="flashcard-audio-btn"
                                            onClick={(event) => {
                                                event.stopPropagation();
                                                if (isFlipped) toggleAudio('word');
                                            }}
                                            tabIndex={isFlipped ? 0 : -1}
                                            aria-label={
                                                audioSource !== 'word' || !isSpeaking
                                                    ? 'Escuchar pronunciación'
                                                    : isPaused
                                                        ? 'Reanudar audio'
                                                        : 'Pausar audio'
                                            }
                                            title={
                                                audioSource !== 'word' || !isSpeaking
                                                    ? 'Escuchar'
                                                    : isPaused
                                                        ? 'Reanudar'
                                                        : 'Pausar'
                                            }
                                        >
                                            <span aria-hidden="true">
                                                {audioSource !== 'word' || !isSpeaking ? '🔊' : isPaused ? '▶' : '⏸'}
                                            </span>
                                        </button>
                                    </div>
                                    {hasExample && (
                                        <div className="flashcard-example">
                                            <strong lang={ttsVoices[targetLang]}>{example.text}</strong>
                                            <p lang="es-MX"><em>({example.es})</em></p>
                                            <div className="flashcard-audio-footer">
                                                <button
                                                    type="button"
                                                    className="flashcard-audio-btn"
                                                    tabIndex={isFlipped ? 0 : -1}
                                                    onClick={event => {
                                                        event.stopPropagation();
                                                        if (isFlipped) toggleAudio('example');
                                                    }}
                                                    aria-label={audioSource === 'example' && isSpeaking
                                                        ? (isPaused ? 'Reanudar frase' : 'Pausar frase')
                                                        : 'Escuchar frase'}
                                                >
                                                    <span aria-hidden="true">
                                                        {audioSource !== 'example' || !isSpeaking ? '🔊' : isPaused ? '▶' : '⏸'}
                                                    </span>
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                        <button
                            type="button"
                            className={`review-star ${isMarked ? 'is-marked' : ''}`}
                            style={{
                                top: '3px',
                                right: '3px',
                                width: '56px',
                                height: '56px',
                                padding: 0,
                                border: 'none',
                                background: 'transparent',
                                boxShadow: 'none',
                                touchAction: 'manipulation'
                            }}
                            onClick={toggleCurrentMark}
                            aria-pressed={isMarked}
                            aria-label={isMarked ? 'Quitar de para repasar' : 'Marcar para repasar'}
                            title={isMarked ? 'Quitar de para repasar' : 'Marcar para repasar'}
                        >
                            <span
                                aria-hidden="true"
                                style={{
                                    width: '38px',
                                    height: '38px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    borderRadius: '50%',
                                    border: '1px solid var(--card-border)',
                                    background: 'var(--card-bg)',
                                    color: isMarked ? '#C98914' : 'var(--muted)',
                                    boxShadow: 'var(--shadow-sm)',
                                    fontSize: '1.35rem',
                                    lineHeight: 1,
                                    pointerEvents: 'none'
                                }}
                            >
                                {isMarked ? '★' : '☆'}
                            </span>
                        </button>
                    </div>

                    {isFlipped && canAssess && (
                        <div className="recall-assessment">
                            {assessment ? (
                                <p className="hint" role="status">
                                    {assessment.outcome === 'correct' ? 'La recordé' : 'No la recordé'} · {assessment.status === 'saving' ? 'Guardando…' : ['saved', 'duplicate'].includes(assessment.status) ? 'Guardado' : 'Solo esta sesión'}
                                </p>
                            ) : (
                                <>
                                    <p className="hint">¿La recordaste antes de voltear?</p>
                                    <div className="recall-actions">
                                        <button type="button" className="pill-btn" onClick={() => learning.recordOutcome(currentCard.id, 'correct')}>La recordé</button>
                                        <button type="button" className="pill-btn" onClick={() => learning.recordOutcome(currentCard.id, 'wrong')}>No la recordé</button>
                                    </div>
                                </>
                            )}
                        </div>
                    )}

                    <div style={{ textAlign: 'center', marginTop: '16px' }}>
                        <p style={{ fontSize: '0.8rem', color: 'var(--muted)', fontWeight: 700, margin: '0 0 8px' }}>
                            Velocidad de reproducción
                        </p>
                        <div style={{ display: 'flex', justifyContent: 'center', gap: '8px' }}>
                            {[0.3, 0.6, 1.0].map(speed => (
                                <button
                                    key={speed}
                                    type="button"
                                    className={`pill-btn speed-btn ${speechRate === speed ? 'active' : ''}`}
                                    aria-pressed={speechRate === speed}
                                    onClick={() => setSpeechRate(speed)}
                                >
                                    {speed}x
                                </button>
                            ))}
                        </div>
                    </div>

                    <nav className="learning-bottom-bar" aria-label="Navegación de tarjetas">
                        <div className="learning-bottom-actions">
                            <button
                                type="button"
                                className="secondary-btn"
                                onClick={() => changeCard(currentIndex - 1)}
                                disabled={currentIndex === 0}
                            >
                                ⏮ Anterior
                            </button>
                            <button
                                type="button"
                                className="secondary-btn"
                                onClick={() => changeCard(currentIndex + 1)}
                                disabled={currentIndex === totalCards - 1}
                            >
                                Siguiente ⏭
                            </button>
                        </div>
                    </nav>
                </>
            )}
        </main>
    );
}
