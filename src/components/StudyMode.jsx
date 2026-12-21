import optionalMissingImages from '../data/optionalMissingImages.json';
import { ttsEngine, TTS_LOCALES as ttsVoices } from '../utils/ttsEngine';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import NumberRangeFilter from './NumberRangeFilter';
import { useLearningProgress } from '../utils/useLearningProgress.js';
import { isId } from '../utils/learningProgress.js';
import { buildLearningPlan } from '../utils/learningSelection.js';
import { REVIEW_STORAGE_KEY, readReviews, reviewModuleKey, markedCardIds } from '../utils/reviewMarks.js';
import { filterCardsByNumberRange, isNumbersModule } from '../utils/numberRanges';

const missingImages = new Set(optionalMissingImages);

const filterReviewCards = (cards, reviewOnly, marked, forgotten) =>
    reviewOnly || forgotten ? cards.filter(card =>
        (reviewOnly && marked.has(String(card.id))) || forgotten?.has(String(card.id))) : cards;

export default function StudyMode({ moduleData, targetLang, onBack, autoPlay, initialIndex = 0 }) {
    const learning = useLearningProgress(moduleData?.moduleId, targetLang, 'recall');
    const [currentIndex, setCurrentIndex] = useState(initialIndex);
    const [isFlipped, setIsFlipped] = useState(false);
    const [speechRate, setSpeechRate] = useState(1.0);
    const [range, setRange] = useState('all');
    const [reviewOnly, setReviewOnly] = useState(false);
    // Freeze the failed-card IDs while the filter is active; refresh on re-entry.
    const [forgottenIds, setForgottenIds] = useState(null);
    const [reviews, setReviews] = useState(() => readReviews() ?? {});
    const localReviewsOnly = useRef(false);
    const originalIndexRef = useRef(initialIndex);
    const audioQueue = useRef({ timer: null, unsubscribe: null, automatic: false });
    const [owner] = useState(() => Symbol('study'));
    const speech = useSyncExternalStore(ttsEngine.subscribe, ttsEngine.getState);
    const isSpeaking = speech.owner === owner && ['starting', 'speaking', 'paused'].includes(speech.status);
    const isPaused = speech.owner === owner && speech.status === 'paused';
    const [source, setAudioSource] = useState(null);
    const audioSource = isSpeaking ? source : null;
    // Gestos táctiles: el deslizamiento navega; un toque sigue volteando.
    const touchStartRef = useRef(null);
    const ignoreFlipUntilRef = useRef(0);


    const clearAudioWait = useCallback(() => {
        const queue = audioQueue.current;
        window.clearTimeout(queue.timer);
        queue.unsubscribe?.();
        queue.timer = null;
        queue.unsubscribe = null;
    }, []);
    const cancelAudio = useCallback(() => {
        clearAudioWait();
        audioQueue.current.automatic = false;
        ttsEngine.cancel(owner);
    }, [clearAudioWait, owner]);

    useEffect(() => {
        const stopAutomatic = () => { if (audioQueue.current.automatic) cancelAudio(); };
        const onVisibility = () => { if (document.hidden) stopAutomatic(); };
        document.addEventListener('visibilitychange', onVisibility);
        window.addEventListener('pagehide', stopAutomatic);
        return () => {
            document.removeEventListener('visibilitychange', onVisibility);
            window.removeEventListener('pagehide', stopAutomatic);
            cancelAudio();
        };
    }, [cancelAudio]);
    useEffect(() => {
        if (!autoPlay && audioQueue.current.automatic) cancelAudio();
    }, [autoPlay, cancelAudio]);

    if (!moduleData || !moduleData.cards) return null;

    const moduleKey = reviewModuleKey(moduleData, targetLang);
    const markedSet = markedCardIds(reviews, moduleData, targetLang);
    const allCards = filterCardsByNumberRange(moduleData, range);
    const plan = buildLearningPlan(allCards, {
        moduleId: moduleData.moduleId, targetLang, snapshot: learning.snapshot,
        markedIds: markedSet, now: learning.now
    });
    const { clockSkew } = plan;
    const latestForgotten = new Set(plan.entries.filter(entry =>
        entry.status !== 'unavailable' && entry.record?.lastOutcome === 'wrong'
    ).map(entry => String(entry.card.id)));
    const filterActive = reviewOnly || forgottenIds !== null;
    const cards = filterReviewCards(allCards, reviewOnly, markedSet, forgottenIds);
    const totalCards = cards.length;
    const currentCard = cards[currentIndex];
    const assessment = learning.attempts.get(currentCard?.id);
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


    const scheduleAutomatic = (callback, delay) => {
        clearAudioWait();
        const queue = audioQueue.current;
        // Do not interrupt another utterance that starts during the gap.
        queue.unsubscribe = ttsEngine.subscribe(() => {
            if (ttsEngine.getState().owner !== null) {
                clearAudioWait();
                queue.automatic = false;
            }
        });
        queue.timer = window.setTimeout(() => {
            clearAudioWait();
            if (queue.automatic && !document.hidden &&
                !['starting', 'speaking', 'paused'].includes(ttsEngine.getState().status)) callback();
            else queue.automatic = false;
        }, delay);
    };


    const changeRange = newRange => {
        cancelAudio();
        setIsFlipped(false);
        setCurrentIndex(0);
        originalIndexRef.current = 0;
        setReviewOnly(false);
        setForgottenIds(null);
        setRange(newRange);
    };

    const changeReviewFilters = (nextReviewOnly, nextForgotten) => {
        cancelAudio();
        setIsFlipped(false);
        const nextActive = nextReviewOnly || nextForgotten !== null;
        if (!filterActive && nextActive) {
            originalIndexRef.current = Math.max(0, allCards.findIndex(card => card.id === currentCard?.id));
        }
        setReviewOnly(nextReviewOnly);
        setForgottenIds(nextForgotten);
        if (!nextActive) {
            setCurrentIndex(Math.min(originalIndexRef.current, Math.max(0, allCards.length - 1)));
            return;
        }
        const nextCards = filterReviewCards(allCards, nextReviewOnly, markedSet, nextForgotten);
        setCurrentIndex(Math.max(0, nextCards.findIndex(card => card.id === currentCard?.id)));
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

        // Animate the visual icon, not the touch target; rapid taps replace the previous animation.
        if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            const icon = event.currentTarget.querySelector('.review-star-icon');
            icon?.getAnimations?.().forEach(animation => animation.cancel());
            icon?.animate?.(isMarked
                ? [{ transform: 'scale(1)' }, { transform: 'scale(.78)' }, { transform: 'scale(1)' }]
                : [{ transform: 'scale(1)' }, { transform: 'scale(1.28) rotate(-10deg)' }, { transform: 'scale(1)' }],
                { duration: 240, easing: 'ease-out' });
        }

        if (reviewOnly) {
            // Account for changes made by other tabs and for the union of both filters.
            const remaining = filterReviewCards(allCards, true, new Set(nextMarked), forgottenIds);
            const sameCard = remaining.findIndex(card => card.id === currentCard.id);
            if (sameCard >= 0) {
                setCurrentIndex(sameCard);
                return;
            }
            cancelAudio();
            setIsFlipped(false);
            if (remaining.length) {
                setCurrentIndex(Math.min(currentIndex, remaining.length - 1));
            } else if (forgottenIds !== null) {
                setCurrentIndex(0);
            } else {
                setReviewOnly(false);
                setCurrentIndex(Math.min(originalIndexRef.current, Math.max(0, allCards.length - 1)));
            }
        }
    };

    const playAudio = (source = 'word', automatic = false) => {
        const text = source === 'example'
            ? (hasExample ? example.text : null)
            : currentCard?.translations?.[targetLang];
        if (!text) return;
        if (!automatic) cancelAudio();
        setAudioSource(source);
        ttsEngine.speak({ owner, text, locale: ttsVoices[targetLang], rate: speechRate,
            onComplete: automatic ? () => {
                if (!audioQueue.current.automatic) return;
                if (source === 'word' && hasExample) scheduleAutomatic(() => playAudio('example', true), 1000);
                else audioQueue.current.automatic = false;
            } : undefined
        });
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
            audioQueue.current.automatic = true;
            scheduleAutomatic(() => playAudio('word', true), 150);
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
        <main className="view learning-navigation-view flashcards-navigation-view">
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
            <p className="progress-percent">Avance: {progressPct}%</p>

            <div className="hero" style={{ padding: '0 0 15px 0' }}>
                <div className="hero-text">
                    <p className="hero-kicker">NIVEL {moduleData.level || 'A1'}</p>
                    <h2 className="hero-title" style={{ fontSize: '2.2rem' }}>
                        <span>{(moduleData.displayTitle ?? moduleData.module)?.toUpperCase()}</span>
                    </h2>
                    <p className="hero-sub">
                        {filterActive ? 'Para repasar · ' : 'Tarjeta '}
                        {totalCards ? currentIndex + 1 : 0} / {totalCards}
                    </p>
                </div>
            </div>

            <div className="review-toolbar" role="group" aria-label="Filtros de repaso">
                <label className="review-filter">
                    <input
                        type="checkbox"
                        checked={reviewOnly}
                        aria-label="Solo para repasar"
                        aria-description={`${markedInRange} ${markedInRange === 1 ? 'tarjeta' : 'tarjetas'}`}
                        onChange={event => changeReviewFilters(event.target.checked, forgottenIds)}
                    />
                    <span>Solo para repasar <span aria-hidden="true">({markedInRange})</span></span>
                </label>
                <label className="review-filter">
                    <input
                        type="checkbox"
                        checked={forgottenIds !== null}
                        disabled={forgottenIds === null && learning.snapshot.status !== 'ok'}
                        aria-label="No recordadas"
                        aria-description={learning.snapshot.status === 'ok' ? `${(forgottenIds ?? latestForgotten).size} ${(forgottenIds ?? latestForgotten).size === 1 ? 'tarjeta' : 'tarjetas'}` : 'Historial no disponible'}
                        onChange={event => changeReviewFilters(reviewOnly, event.target.checked ? latestForgotten : null)}
                    />
                    <span>No recordadas {(forgottenIds !== null || learning.snapshot.status === 'ok') &&
                        <span aria-hidden="true">({(forgottenIds ?? latestForgotten).size})</span>}</span>
                </label>
            </div>

            {clockSkew && <p className="hint" role="status">Hay resultados con fecha futura. Comprueba la hora del dispositivo.</p>}
            {learning.warning && <p className="hint" role="status">{learning.warning}</p>}

            {!currentCard ? (
                <div className="review-empty card">
                    <p>{filterActive
                        ? 'No hay tarjetas que coincidan con los filtros seleccionados.'
                        : 'No hay tarjetas en este rango. Elige otro para continuar.'}</p>
                    {filterActive && (
                        <button className="pill-btn" onClick={() => changeReviewFilters(false, null)}>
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
                            onClick={toggleCurrentMark}
                            aria-pressed={isMarked}
                            aria-label={isMarked ? 'Quitar de para repasar' : 'Marcar para repasar'}
                            title={isMarked ? 'Quitar de para repasar' : 'Marcar para repasar'}
                        >
                            <span className="review-star-icon" aria-hidden="true">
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
