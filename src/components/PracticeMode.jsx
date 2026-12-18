import { ttsEngine, TTS_LOCALES } from '../utils/ttsEngine';

import { useState, useEffect, useCallback, useSyncExternalStore } from 'react';
import NumberRangeFilter from './NumberRangeFilter';
import {
    filterCardsByNumberRange,
    isNumbersModule
} from '../utils/numberRanges';


// Barajado Fisher-Yates sin modificar el arreglo original.
function shuffle(items) {
    const result = [...items];

    for (let i = result.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [result[i], result[j]] = [result[j], result[i]];
    }

    return result;
}

// Generar una secuencia estable de preguntas.
function createPracticeQuestions(moduleData, range) {
    if (!moduleData?.cards) return [];

    const pool = filterCardsByNumberRange(moduleData, range);

    // Evita repetir alternativas dentro de una pregunta.
    const uniqueCards = [
        ...new Map(pool.map(card => [card.id, card])).values()
    ];

    if (uniqueCards.length < 4) return [];

    return shuffle(uniqueCards).map(correctCard => {
        const distractors = shuffle(
            uniqueCards.filter(card => card.id !== correctCard.id)
        ).slice(0, 3);

        return {
            correctCard,
            options: shuffle([correctCard, ...distractors])
        };
    });
}

export default function PracticeMode({
    moduleData,
    targetLang,
    onBack
}) {
    const [range, setRange] = useState('all');
    const [questions, setQuestions] = useState(
        () => createPracticeQuestions(moduleData, 'all')
    );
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

    const score = Object.values(answers)
        .filter(answer => answer.hasAnswered && !answer.isHintActive && answer.wrongGuesses.length === 0).length;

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

    // Al cambiar el rango, iniciar una práctica nueva.
    const changeRange = newRange => {
        ttsEngine.cancel(owner);

        setRange(newRange);
        setQuestions(createPracticeQuestions(moduleData, newRange));
        setCurrentIndex(0);
        setAnswers({});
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

        playAudio();

        if (card.id === currentCorrectCard.id) {
            updateCurrentAnswer({ hasAnswered: true });
        } else {
            updateCurrentAnswer({
                wrongGuesses: [...wrongGuesses, card.id]
            });
        }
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
                        Resueltas sin pista ni errores: {score}
                    </p>
                </div>
            </div>

            {totalCards === 0 ? (
                <p className="hint" style={{ textAlign: 'center' }}>
                    Se necesitan al menos 4 tarjetas diferentes
                    para practicar en este rango.
                </p>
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

                    {/* Cuatro respuestas posibles */}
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

                    {/* Barra inferior fija de práctica */}
                    <div className="practice-bottom-bar">
                        <div className="practice-bottom-actions">
                            <button
                                type="button"
                                className="ghost-btn"
                                onClick={() => updateCurrentAnswer({
                                    isHintActive: true
                                })}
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
