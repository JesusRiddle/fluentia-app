import { prepareSpeechText } from './prepareSpeechText.js';

export const TTS_LOCALES = Object.freeze({
    es: 'es-MX', en: 'en-US', fr: 'fr-FR', it: 'it-IT', pt: 'pt-BR', de: 'de-DE'
});

const normalizeLocale = locale => locale.replace(/_/g, '-').toLowerCase();

export function matchingVoices(voices, locale) {
    const target = normalizeLocale(locale);
    const language = target.split('-')[0];
    return voices.filter(voice => typeof voice.lang === 'string' &&
        normalizeLocale(voice.lang).split('-')[0] === language)
        .sort((a, b) => Number(normalizeLocale(b.lang) === target) -
            Number(normalizeLocale(a.lang) === target));
}

export function createWebSpeechAdapter(browser = globalThis) {
    const synthesis = browser.speechSynthesis;
    const Utterance = browser.SpeechSynthesisUtterance;
    return {
        available: Boolean(synthesis && typeof Utterance === 'function'),
        getVoices: () => synthesis?.getVoices?.() ?? [],
        subscribeVoices(listener) {
            synthesis?.addEventListener?.('voiceschanged', listener);
            return () => synthesis?.removeEventListener?.('voiceschanged', listener);
        },
        speak(request, events) {
            const utterance = new Utterance(request.text);
            utterance.lang = request.locale;
            utterance.rate = request.rate;
            if (request.voice) utterance.voice = request.voice;
            utterance.onstart = events.start;
            utterance.onpause = events.pause;
            utterance.onresume = events.resume;
            utterance.onend = events.end;
            utterance.onerror = events.error;
            synthesis.speak(utterance);
        },
        cancel: () => synthesis?.cancel(),
        pause: () => synthesis?.pause(),
        resume: () => synthesis?.resume()
    };
}

export function createTtsEngine(adapter = createWebSpeechAdapter()) {
    let state = { status: 'idle', owner: null, error: null };
    let generation = 0;
    const listeners = new Set();

    function getVoices() {
        try {
            return Array.from(adapter.getVoices?.() ?? []);
        } catch {
            return [];
        }
    }

    function getVoiceAvailability(locale) {
        const voices = matchingVoices(getVoices(), locale);
        return {
            local: voices.filter(voice => voice.localService === true),
            other: voices.filter(voice => voice.localService !== true)
        };
    }

    function publish(status, owner = null, error = null) {
        state = { status, owner, error };
        listeners.forEach(listener => listener());
    }

    function cancel(owner) {
        if (owner !== undefined && owner !== state.owner) return;
        generation += 1;
        try {
            adapter.cancel();
        } finally {
            publish('idle');
        }
    }

    function speak({ owner, text, locale, rate = 1, voice }) {
        if (owner == null || typeof text !== 'string' || !text.trim() ||
            typeof locale !== 'string' || !locale.trim() ||
            !Number.isFinite(rate) || rate < 0.1 || rate > 10) return false;
        cancel();
        if (!adapter.available) {
            publish('error', owner, 'api-unavailable');
            return false;
        }
        const { local } = getVoiceAvailability(locale);
        const selected = voice
            ? local.find(candidate => candidate === voice ||
                (voice.voiceURI && candidate.voiceURI === voice.voiceURI &&
                    candidate.lang === voice.lang))
            : local[0];
        if (!selected) {
            publish('error', owner, 'local-voice-unavailable');
            return false;
        }
        const id = ++generation;
        const active = () => id === generation;
        const finish = error => {
            if (!active()) return;
            generation += 1;
            publish(error ? 'error' : 'idle', error ? owner : null, error);
        };
        publish('starting', owner);
        try {
            adapter.speak({ text: prepareSpeechText(text), locale, rate, voice: selected }, {
                start: () => { if (active()) publish('speaking', owner); },
                pause: () => { if (active()) publish('paused', owner); },
                resume: () => { if (active()) publish('speaking', owner); },
                end: () => finish(null),
                error: event => finish(event?.error || 'speech-failed')
            });
            return true;
        } catch {
            finish('speech-failed');
            return false;
        }
    }

    return {
        available: adapter.available,
        getState: () => state,
        getVoices,
        getVoiceAvailability,
        subscribeVoices(listener) {
            return adapter.subscribeVoices?.(listener) ?? (() => {});
        },
        subscribe(listener) {
            listeners.add(listener);
            return () => listeners.delete(listener);
        },
        speak,
        cancel,
        pause(owner) {
            if (state.owner === owner && state.status === 'speaking') adapter.pause();
        },
        resume(owner) {
            if (state.owner === owner && state.status === 'paused') adapter.resume();
        }
    };
}

export const ttsEngine = createTtsEngine();
