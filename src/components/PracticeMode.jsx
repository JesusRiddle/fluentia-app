import { ttsEngine, TTS_LOCALES } from '../utils/ttsEngine';

import { useState, useEffect, useCallback, useSyncExternalStore } from 'react';
import NumberRangeFilter from './NumberRangeFilter';
import {
    filterCardsByNumberRange,
    isNumbersModule
} from '../utils/numberRanges';
import { createPracticeQuestions } from '../utils/practiceQuestions.js';
import { useLearningProgress } from '../utils/useLearningProgress.js';
import { buildLearningPlan, orderLearningCards } from '../utils/learningSelection.js';
import { readReviews, markedCardIds } from '../utils/reviewMarks.js';

export default function PracticeMode({
    moduleData,
    targetLang,
    onBack,
    onStudy
}) {
    const learning = useLearningProgress(moduleData?.moduleId, targetLang, 'recognition');
    const [range, setRange] = useState('all');
    const [order, setOrder] = useState('random');
    const [notice, setNotice] = useState(null);
    const [questionSet, setQuestionSet] = useState(
        () => createPracticeQuestions(moduleData, targetLang, 'all')
    );
    const { questions, omitted } = questionSet;
    const [currentIndex, setCurrentIndex] = useState(0);
    const [answers, setAnswers] = useState({});
    const [speechRate, setSpeechRate] = useState(1.0);
    const [showWrittenQuestion, setShowWrittenQuestion] = useState(false);
    const [owner] = useState(() => Symbol('practice'));
    const speech = useSyncExternalStore(ttsEngine.subscribe, ttsEngine.getState);
    const [, refreshVoices] = useState(0);
    useEffect(() => ttsEngine.subscribeVoices(() => refreshVoices(n => n + 1)), []);
    const audioAvailable = ttsEngine.available && ttsEngine.getVoiceAvailability(TTS_LOCALES[targetLang]).local.length > 0;
    const audioFailed = speech.owner === owner && speech.status === 'error';

    const totalCards = questions.length;
    const currentQuestion = questions[currentIndex];
    const currentCorrectCard = currentQuestion?.correctCard;

    const currentAnswer = answers[currentIndex] || {
        hasAnswered: false,
        wrongGuesses: [],
        isHintActive: false
    };

    const {
        hasAnswered,
        wrongGuesses,
        isHintActive
    } = currentAnswer;

    const scored = [...learning.attempts.values()];
    const score = scored.filter(attempt => attempt.outcome === 'correct').length;
    const errors = scored.filter(attempt => attempt.outcome === 'wrong').length;
    const assisted = scored.filter(attempt => attempt.outcome === 'assisted').length;
    const assessment = learning.attempts.get(currentCorrectCard?.id);

    const plan = buildLearningPlan(questions.map(question => question.correctCard), {
        moduleId: moduleData?.moduleId, targetLang, track: 'recognition',
        snapshot: learning.snapshot, now: learning.now
    });
    const { counts } = plan;

    // Misma fórmula de avance que Flashcards.
    const progressPct = totalCards > 1
        ? Math.round((currentIndex / (totalCards - 1)) * 100)
        : totalCards === 1 ? 100 : 0;

    const playAudio = useCallback((card = currentCorrectCard) => {
        const text = card?.translations?.[targetLang];
        if (text) ttsEngine.speak({ owner, text, locale: TTS_LOCALES[targetLang], rate: speechRate });
    }, [currentCorrectCard, targetLang, speechRate, owner]);

    // Reproduce la pregunta actual automáticamente.
    useEffect(() => {
        if (!currentCorrectCard) return;

        const timer = setTimeout(() => {
            playAudio(currentCorrectCard);
        }, 150);

        return () => {
            clearTimeout(timer);
            ttsEngine.cancel(owner);
        };
    }, [currentCorrectCard, playAudio, owner]);

    // Navegación sin generar preguntas nuevas.
    const changeCard = newIndex => {
        if (newIndex < 0 || newIndex >= totalCards) return;

        ttsEngine.cancel(owner);
        setCurrentIndex(newIndex);
    };

    // New order/range rebuilds the questions, not the session's first outcomes.
    const resetQuestions = (newRange, kind, orderedIds, message = null) => {
        ttsEngine.cancel(owner);
        setRange(newRange);
        setOrder(kind);
        setNotice(message);
        setQuestionSet(createPracticeQuestions(moduleData, targetLang, newRange, { orderedIds }));
        setCurrentIndex(0);
        setAnswers({});
    };

    const changeRange = newRange => resetQuestions(newRange, 'random');
    const changeOrder = kind => {
        if (kind === 'random') {
            resetQuestions(range, kind);
            return;
        }
        const evaluable = new Set(questions.map(question => question.correctCard.id));
        const candidates = filterCardsByNumberRange(moduleData, range).filter(card => evaluable.has(card.id));
        const selection = buildLearningPlan(candidates, {
            moduleId: moduleData.moduleId, targetLang, track: 'recognition', snapshot: learning.snapshot,
            markedIds: markedCardIds(readReviews(), moduleData, targetLang), now: learning.now
        });
        const ids = orderLearningCards(selection, kind).map(card => card.id);
        const message = selection.counts.unavailable
            ? 'Ordenado con historial no disponible o parcial.'
            : kind === 'review' && selection.counts.review === 0
                ? 'No hay repaso pendiente en los datos disponibles; se incluye repaso libre.' : null;
        resetQuestions(range, kind, ids, message);
    };

    const updateCurrentAnswer = changes => {
        setAnswers(previous => ({
            ...previous,
            [currentIndex]: {
                hasAnswered: false,
                wrongGuesses: [],
                isHintActive: false,
                ...previous[currentIndex],
                ...changes
            }
        }));
    };

    const handleBubbleClick = card => {
        if (!currentCorrectCard || hasAnswered) return;
        if (wrongGuesses.includes(card.id)) return;

        const outcome = isHintActive ? 'assisted' : card.id === currentCorrectCard.id ? 'correct' : 'wrong';
        learning.recordOutcome(currentCorrectCard.id, outcome);
        playAudio();

        if (card.id === currentCorrectCard.id) {
            updateCurrentAnswer({ hasAnswered: true });
        } else {
            updateCurrentAnswer({
                wrongGuesses: [...wrongGuesses, card.id]
            });
        }
    };

    const handleHint = () => {
        if (!currentCorrectCard || hasAnswered || isHintActive) return;
        learning.recordOutcome(currentCorrectCard.id, 'assisted');
        updateCurrentAnswer({ isHintActive: true });
    };

    if (!moduleData?.cards) return null;

    return (
        <main className="view practice-view">

            {/* Controles superiores */}
            <div className="progress-top study-controls">
                <div className="study-range-group">
                    {isNumbersModule(moduleData) && (
                        <NumberRangeFilter
                            value={range}
                            onChange={changeRange}
                        />
                    )}

                    <span className="progress-count">
                        {totalCards ? currentIndex + 1 : 0} / {totalCards}
                    </span>
                </div>

                <button className="pill-btn" onClick={onBack}>
                    ← Regresar
                </button>
            </div>

            {/* Barra de progreso idéntica a Flashcards */}
            <div className="progress-track-wrap">
                <input
                    type="range"
                    className="progress-track"
                    min="0"
                    max={Math.max(0, totalCards - 1)}
                    value={currentIndex}
                    onChange={e => changeCard(Number(e.target.value))}
                    disabled={totalCards === 0}
                    style={{ '--fill': `${progressPct}%` }}
                    aria-label="Navegar entre preguntas"
                />
            </div>

            <p className="progress-percent">
                Posición: {progressPct}%
            </p>

            {/* Encabezado del módulo */}
            <div className="hero" style={{ padding: '0 0 15px 0' }}>
                <div className="hero-text">
                    <p className="hero-kicker">
                        NIVEL {moduleData.level || 'A1'} · PRÁCTICA
                    </p>

                    <h2
                        className="hero-title"
                        style={{ fontSize: '2rem' }}
                    >
                        <span>
                            {(moduleData.displayTitle ?? moduleData.module)?.toUpperCase()}
                        </span>
                    </h2>

                    <p className="hint">
                        Primer resultado por tarjeta en esta sesión: {score} correctas · {errors} fallidas · {assisted} asistidas
                    </p>
                </div>
            </div>

            <section className="learning-selection" aria-label="Reconocimiento y selección de preguntas">
                {learning.snapshot.status === 'loading' ? <p className="hint">Consultando historial…</p>
                    : learning.snapshot.status === 'ok' ? (
                        <p className="hint">
                            Reconocimiento: {counts.unassessed} sin evaluar · {counts.due} pendientes · {counts.scheduled} programadas
                            {counts.unavailable > 0 && ` · ${counts.unavailable} sin historial disponible`}
                        </p>
                    ) : <p className="hint">Reconocimiento: historial no disponible</p>}
                <div className="learning-order" role="group" aria-label="Orden de preguntas">
                    {[['random', 'Aleatorio'], ['vocabulary', 'Vocabulario'], ['review', 'Repaso prioritario']].map(([kind, label]) => (
                        <button type="button" key={kind} className="pill-btn"
                            aria-pressed={order === kind} onClick={() => changeOrder(kind)}>{label}</button>
                    ))}
                </div>
                {notice && <p className="hint" role="status">{notice}</p>}
                {plan.clockSkew && <p className="hint" role="status">Hay resultados con fecha futura. Comprueba la hora del dispositivo.</p>}
                {omitted > 0 && <p className="hint">{omitted} tarjetas sin pregunta evaluable por ambigüedad o falta de opciones distintas.</p>}
                {learning.warning && <p className="hint" role="status">{learning.warning}</p>}
            </section>

            {totalCards === 0 ? (
                <div className="review-empty card">
                    <p>No hay preguntas con al menos dos opciones distintas en este rango. Puedes estudiar las tarjetas en Flashcards.</p>
                    <button type="button" className="pill-btn" onClick={onStudy}>Ir a Flashcards</button>
                </div>
            ) : (
                <>
                    {/* Reproductor compacto y respuesta revelada */}
                    <div
                        className="card practice-audio-card"
                        style={{
                            height: 'auto',
                            minHeight: 0,
                            padding: '14px 12px',
                            marginBottom: '12px',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'flex-start',
                            gap: '6px',
                            textAlign: 'center'
                        }}
                    >
                        <button
                            type="button"
                            onClick={() => playAudio()}
                            disabled={!audioAvailable}
                            aria-label="Repetir pronunciación"
                            title="Repetir pronunciación"
                            style={{
                                width: '52px',
                                height: '52px',
                                minWidth: '52px',
                                minHeight: '52px',
                                flex: '0 0 52px',
                                padding: 0,
                                border: 0,
                                borderRadius: '50%',
                                background: 'var(--primary)',
                                color: '#fff',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '1.45rem',
                                lineHeight: 1,
                                cursor: 'pointer'
                            }}
                        >
                            <span aria-hidden="true">🔊</span>
                        </button>

                        <p className="hint" style={{ margin: 0, lineHeight: 1.3 }}>
                            {audioAvailable ? "Presiona para repetir el audio" : "Pronunciación no disponible; lee la pregunta."}
                        </p>

                        {audioAvailable && !hasAnswered && (
                            <button type="button" className="pill-btn" aria-pressed={showWrittenQuestion}
                                onClick={() => setShowWrittenQuestion(value => !value)}>
                                {showWrittenQuestion ? "Ocultar pregunta escrita" : "Ver pregunta escrita"}
                            </button>
                        )}
                        {!hasAnswered && (!audioAvailable || audioFailed || showWrittenQuestion) && (
                            <p className="practice-written-question" lang={targetLang}>
                                {currentCorrectCard?.translations?.[targetLang]}
                            </p>
                        )}

                        {hasAnswered && (
                            <div
                                style={{
                                    width: '100%',
                                    fontSize:
                                        (
                                            (currentCorrectCard?.es?.length ?? 0) +
                                            (currentCorrectCard?.translations?.[targetLang]?.length ?? 0)
                                        ) > 90
                                            ? 'clamp(0.9rem, 3.2vw, 1rem)'
                                            : 'clamp(1rem, 3.8vw, 1.2rem)',
                                    fontWeight: 800,
                                    lineHeight: 1.3,
                                    color: 'var(--primary)',
                                    margin: '2px 0 0',
                                    minHeight: 0,
                                    overflowWrap: 'anywhere'
                                }}
                            >
                                {currentCorrectCard?.es} ={' '}
                                {currentCorrectCard?.translations?.[targetLang]}
                            </div>
                        )}

                        {hasAnswered &&
                            (currentCorrectCard?.notes?.es || currentCorrectCard?.notes?.[targetLang]) && (
                                <div
                                    className="practice-answer-notes"
                                    style={{ marginTop: 0, gap: '4px' }}
                                >
                                    {currentCorrectCard?.notes?.es && (
                                        <p className="practice-answer-note">
                                            {currentCorrectCard.notes.es}
                                        </p>
                                    )}
                                    {currentCorrectCard?.notes?.[targetLang] && (
                                        <p className="practice-answer-note">
                                            {currentCorrectCard.notes[targetLang]}
                                        </p>
                                    )}
                                </div>
                            )}

                        {/* Velocidad: sin espacios o alturas artificiales */}
                        <div
                            style={{
                                textAlign: 'center',
                                width: '100%',
                                marginTop: '12px'
                            }}
                        >


                            <div style={{
                                display: 'flex',
                                justifyContent: 'center',
                                gap: '8px'
                            }}>
                                {[0.3, 0.6, 1.0].map(speed => (
                                    <button
                                        key={speed}
                                        type="button"
                                        className={`pill-btn speed-btn ${speechRate === speed ? 'active' : ''}`}
                                        disabled={!audioAvailable}
                                        aria-pressed={speechRate === speed}
                                        onClick={() => setSpeechRate(speed)}
                                    >
                                        {speed}x
                                    </button>
                                ))}
                            </div>
                            <p style={{
                                fontSize: '0.8rem',
                                color: 'var(--muted)',
                                fontWeight: 700,
                                margin: '5px 0 1px',
                                lineHeight: 1.3
                            }}>
                                Velocidad de reproducción
                            </p>
                        </div>
                    </div>

                    {/* Entre dos y cuatro respuestas distintas. */}
                    <div id="bubbles-container">
                        {currentQuestion.options.map(card => {
                            const isCorrect =
                                card.id === currentCorrectCard.id;

                            const isWrong =
                                wrongGuesses.includes(card.id);

                            const isHinted =
                                isHintActive && isCorrect && !hasAnswered;

                            let bubbleClass = 'bubble-option';

                            if (hasAnswered && isCorrect) {
                                bubbleClass += ' correct';
                            }

                            if (isWrong) {
                                bubbleClass += ' incorrect';
                            }

                            return (
                                <button
                                    key={card.id}
                                    type="button"
                                    className={bubbleClass}
                                    onClick={() => handleBubbleClick(card)}
                                    disabled={isWrong || hasAnswered}
                                    style={isHinted ? {
                                        borderColor: 'var(--primary)',
                                        background: 'var(--primary-soft)'
                                    } : {}}
                                >
                                    {card.es}
                                </button>
                            );
                        })}
                    </div>

                    {assessment && <p className="hint learning-card-status" role="status">
                        {assessment.outcome === 'correct' ? 'Primer intento correcto' :
                            assessment.outcome === 'wrong' ? 'Primer intento fallido' : 'Con pista'} · {
                            assessment.status === 'saving' ? 'Guardando…' :
                                ['saved', 'duplicate'].includes(assessment.status) ? 'Guardado' : 'Solo esta sesión'}
                    </p>}

                    {/* Barra inferior fija de práctica */}
                    <div className="practice-bottom-bar">
                        <div className="practice-bottom-actions">
                            <button
                                type="button"
                                className="ghost-btn"
                                onClick={handleHint}
                                disabled={hasAnswered || isHintActive}
                            >
                                👁️ Pista
                            </button>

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
                    </div>



                </>
            )}
        </main>
    );
}
