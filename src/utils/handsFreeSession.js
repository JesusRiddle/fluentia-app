import { ttsEngine } from './ttsEngine.js';

export function createHandsFreeSession(engine = ttsEngine, onChange = () => {}) {
    const owner = Symbol('hands-free');
    let sequence = [], index = 0, generation = 0, timer, unsubscribe;
    let status = 'ready', deadline = 0, limitTimer;
    let repeat = false, round = 1, onBoundary = () => {};

    function publish(next, error = null) {
        status = next;
        onChange({ status, index, total: sequence.length, error, round, deadline });
    }

    function cancelSegment() {
        generation++;
        clearTimeout(timer);
        unsubscribe?.();
        unsubscribe = undefined;
        engine.cancel(owner);
    }

    function stop(next = 'finished', error = null) {
        cancelSegment();
        clearTimeout(limitTimer);
        publish(next, error);
    }

    function play() {
        if (status !== 'playing') return;
        if (Date.now() >= deadline) return stop();
        if (['starting', 'speaking', 'paused'].includes(engine.getState().status)) return stop('error', 'interrupted');
        if (index >= sequence.length && repeat) {
            index = 0;
            round++;
            publish('playing');
        }
        const step = sequence[index];
        if (!step) return stop();
        const id = ++generation;
        const advance = () => {
            if (id !== generation || status !== 'playing') return;
            unsubscribe?.();
            unsubscribe = undefined;
            if (Date.now() >= deadline) return stop();
            const next = ++generation;
            index++;
            if (step.cardEnd) {
                const nextCard = sequence[index]?.cardStart ? sequence[index] : sequence[index + 1];
                const firstCard = sequence[0];
                if (nextCard?.cardStart && nextCard.cardId) onBoundary({ round, nextCardId: nextCard.cardId, updatedAt: Date.now() });
                else if (repeat && firstCard?.cardStart && firstCard.cardId) onBoundary({ round: round + 1, nextCardId: firstCard.cardId, updatedAt: Date.now() });
            }
            publish('playing');
            timer = setTimeout(() => {
                if (next === generation) play();
            }, 0);
        };
        if (step.type === 'pause') {
            unsubscribe = engine.subscribe(() => {
                if (id === generation && engine.getState().owner !== null) stop('error', 'interrupted');
            });
            timer = setTimeout(advance, step.ms);
            return;
        }
        let started = false;
        unsubscribe = engine.subscribe(() => {
            const state = engine.getState();
            if (id !== generation) return;
            if (state.owner === owner && state.status === 'error') {
                stop('error', state.error);
            } else if (state.owner === owner && state.status === 'paused') {
                cancelSegment();
                publish('paused');
            } else if (state.owner === owner && state.status === 'starting') {
                started = true;
            } else if (started && state.owner !== owner) {
                // Natural completion arrives synchronously after idle publication.
                queueMicrotask(() => {
                    if (id === generation && status === 'playing') stop('error', 'interrupted');
                });
            }
        });
        const accepted = engine.speak({
            owner, text: step.text, locale: step.locale,
            onComplete: advance
        });
        if (!accepted && id === generation) stop('error', 'speech-failed');
    }

    return {
        start(steps, minutes = 10, options = {}) {
            stop('ready');
            sequence = Array.isArray(steps) ? steps.slice() : [];
            repeat = options.repeat === true;
            round = Number.isSafeInteger(options.round) && options.round >= 1 ? options.round : 1;
            onBoundary = typeof options.onBoundary === 'function' ? options.onBoundary : () => {};
            index = 0;
            deadline = 0;
            if (!sequence.length) return publish('error', 'empty-sequence');
            if (options.nextCardId !== undefined) {
                index = sequence.findIndex(step => step.cardStart && step.cardId === options.nextCardId);
                if (index < 0) return publish('error', 'missing-card');
            }
            if (repeat) sequence.push({ type: 'pause', ms: Math.max(1000, Number.isFinite(options.roundPauseMs) ? Math.min(60000, options.roundPauseMs) : 1000) });
            if (!engine.available || sequence.some(step => step.type === 'speech' &&
                !engine.getVoiceAvailability(step.locale).local.length)) {
                return publish('error', 'local-voice-unavailable');
            }
            const duration = Number.isFinite(minutes) ? Math.max(1, Math.min(60, minutes)) : 10;
            const now = Date.now();
            deadline = Number.isFinite(options.deadline) ? Math.min(options.deadline, now + duration * 60000) : now + duration * 60000;
            if (now >= deadline) return stop();
            limitTimer = setTimeout(() => stop(), deadline - now);
            publish('playing');
            play();
        },
        pause() {
            if (status !== 'playing') return;
            cancelSegment();
            publish('paused');
        },
        resume() {
            if (status !== 'paused') return;
            if (Date.now() >= deadline) return stop();
            publish('playing');
            play();
        },
        stop: () => stop()
    };
}
