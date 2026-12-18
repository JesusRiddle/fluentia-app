import { prepareSpeechText } from './prepareSpeechText.js';
import { readPreference, writePreference } from './browserSafety.js';

export const TTS_LOCALES = Object.freeze({
    es: 'es-MX', en: 'en-US', fr: 'fr-FR', it: 'it-IT', pt: 'pt-BR', de: 'de-DE'
});

const normalizeLocale = locale => typeof locale === 'string' ? locale.trim().replace(/_/g, '-').toLowerCase() : '';

export function matchingVoices(voices, locale) {
    const target = normalizeLocale(locale);
    const language = target.split('-')[0];
    if (!language) return [];
    return voices.filter(voice => typeof voice?.lang === 'string' &&
        normalizeLocale(voice.lang).split('-')[0] === language)
        .sort((a, b) => Number(normalizeLocale(b.lang) === target) -
            Number(normalizeLocale(a.lang) === target));
}

export function createWebSpeechAdapter(browser = globalThis) {
    const synthesis = browser.speechSynthesis;
    const Utterance = browser.SpeechSynthesisUtterance;
    return {
        available: Boolean(typeof synthesis?.speak === 'function' && typeof synthesis?.cancel === 'function' && typeof Utterance === 'function'),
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
        cancel: () => synthesis?.cancel?.(),
        pause: () => synthesis?.pause?.(),
        resume: () => synthesis?.resume?.()
    };
}

const VOICE_KEY = 'fluentia_tts_voices_v1';
const voiceId = voice => typeof voice?.lang === 'string'
    ? JSON.stringify([voice.voiceURI || '', normalizeLocale(voice.lang), voice.name || '']) : null;
const languageKey = locale => normalizeLocale(locale).split('-')[0];

export function createTtsEngine(adapter = createWebSpeechAdapter(), preferences = {
    read: readPreference, write: writePreference
}) {
    const preferred = new Map();
    try {
        const saved = JSON.parse(preferences.read(VOICE_KEY) || '{}');
        for (const language of Object.keys(TTS_LOCALES)) {
            if (typeof saved?.[language] === 'string') preferred.set(language, saved[language]);
        }
    } catch { /* Invalid or unavailable storage: use automatic selection. */ }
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

    function getPreferredVoice(locale) {
        const id = preferred.get(languageKey(locale));
        return getVoiceAvailability(locale).local.find(voice => voiceId(voice) === id) ?? null;
    }

    function setPreferredVoice(locale, voice) {
        const language = languageKey(locale);
        if (!Object.hasOwn(TTS_LOCALES, language)) return false;
        if (voice == null) {
            preferred.delete(language);
        } else {
            const candidate = getVoiceAvailability(locale).local.find(item =>
                voiceId(item) === voiceId(voice));
            if (!candidate) return false;
            preferred.set(language, voiceId(candidate));
        }
        try {
            preferences.write(VOICE_KEY, JSON.stringify(Object.fromEntries(preferred)));
        } catch { /* Keep the session preference if storage is unavailable. */ }
        return true;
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
        } catch {
            publish('error', null, 'speech-failed');
            return false;
        }
        publish('idle');
        return true;
    }

    function speak({ owner, text, locale, rate = 1, voice }) {
        if (owner == null || typeof text !== 'string' || !text.trim() ||
            typeof locale !== 'string' || !locale.trim() ||
            !Number.isFinite(rate) || rate < 0.1 || rate > 10) return false;
        if (cancel() === false) return false;
        if (!adapter.available) {
            publish('error', owner, 'api-unavailable');
            return false;
        }
        const { local } = getVoiceAvailability(locale);
        const requestedId = voice ? voiceId(voice) : preferred.get(languageKey(locale));
        const selected = local.find(candidate => voiceId(candidate) === requestedId) ?? local[0];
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
            adapter.speak({ text: prepareSpeechText(text), locale: selected.lang, rate, voice: selected }, {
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
        getPreferredVoice,
        setPreferredVoice,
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
