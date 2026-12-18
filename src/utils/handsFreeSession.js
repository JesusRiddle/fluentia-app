import { ttsEngine } from './ttsEngine.js';

export function createHandsFreeSession(engine = ttsEngine, onChange = () => {}) {
    const owner = Symbol('hands-free');
    let sequence = [], index = 0, generation = 0, timer, unsubscribe;
    let status = 'ready', deadline = 0, limitTimer;

    function publish(next, error = null) {
        status = next;
        onChange({ status, index, total: sequence.length, error });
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
        start(steps, minutes = 10) {
            stop('ready');
            sequence = Array.isArray(steps) ? steps.slice() : [];
            index = 0;
            if (!sequence.length) return publish('error', 'empty-sequence');
            if (!engine.available || sequence.some(step => step.type === 'speech' &&
                !engine.getVoiceAvailability(step.locale).local.length)) {
                return publish('error', 'local-voice-unavailable');
            }
            const duration = Number.isFinite(minutes) ? Math.max(1, Math.min(60, minutes)) : 10;
            deadline = Date.now() + duration * 60000;
            limitTimer = setTimeout(() => stop(), duration * 60000);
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
