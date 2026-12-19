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
    let synthesis, Utterance;
    try {
        synthesis = browser.speechSynthesis;
        Utterance = browser.SpeechSynthesisUtterance;
    } catch { synthesis = undefined; }
    let currentUtterance;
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
            const finish = callback => event => {
                if (currentUtterance === utterance) currentUtterance = null;
                callback(event);
            };
            utterance.onend = finish(events.end);
            utterance.onerror = finish(events.error);
            currentUtterance = utterance;
            try { synthesis.speak(utterance); }
            catch (error) { currentUtterance = null; throw error; }
        },
        cancel() {
            synthesis?.cancel?.();
            currentUtterance = null;
        },
        pause: () => synthesis.pause(),
        resume: () => synthesis.resume()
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
    let timer;
    let playbackLimit = 0;

    function invalidate() {
        generation += 1;
        clearTimeout(timer);
    }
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

    function stop(error = null, owner = state.owner) {
        invalidate();
        try {
            adapter.cancel();
        } catch {
            publish('error', owner, 'speech-failed');
            return false;
        }
        publish(error ? 'error' : 'idle', error ? owner : null, error);
        return true;
    }

    function cancel(owner) {
        if (owner !== undefined && owner !== state.owner) return false;
        return stop();
    }

    function armTimeout(ms, id) {
        clearTimeout(timer);
        timer = setTimeout(() => {
            if (id === generation) stop('timeout');
        }, ms);
    }

    function speak({ owner, text, locale, rate = 1, voice, onComplete }) {
        if (owner == null || typeof text !== 'string' || !text.trim() ||
            typeof locale !== 'string' || !locale.trim() ||
            !Number.isFinite(rate) || rate < 0.1 || rate > 10) return false;
        if (!adapter.available) {
            publish('error', owner, 'api-unavailable');
            return false;
        }
        if (!stop(null, owner)) return false;
        const { local } = getVoiceAvailability(locale);
        const requestedId = voice ? voiceId(voice) : preferred.get(languageKey(locale));
        const selected = local.find(candidate => voiceId(candidate) === requestedId) ?? local[0];
        if (!selected) {
            publish('error', owner, 'local-voice-unavailable');
            return false;
        }
        const id = ++generation;
        const active = () => id === generation;
        const spokenText = prepareSpeechText(text);
        playbackLimit = Math.min(300000, Math.max(15000, spokenText.length * 200 / rate + 5000));
        const finish = (error, completed = false) => {
            if (!active()) return;
            if (error) stop(error, owner);
            else {
                invalidate();
                publish('idle');
                if (completed) onComplete?.();
            }
        };
        publish('starting', owner);
        if (!active()) return false;
        armTimeout(10000, id);
        try {
            adapter.speak({ text: spokenText, locale: selected.lang, rate, voice: selected }, {
                start: () => {
                    if (!active() || state.status !== 'starting') return;
                    armTimeout(playbackLimit, id);
                    publish('speaking', owner);
                },
                pause: () => {
                    if (!active() || state.status !== 'speaking') return;
                    clearTimeout(timer);
                    publish('paused', owner);
                },
                resume: () => {
                    if (!active() || state.status !== 'paused') return;
                    armTimeout(playbackLimit, id);
                    publish('speaking', owner);
                },
                end: () => finish(null, true),
                error: event => {
                    if (!active()) return;
                    if (['canceled', 'interrupted'].includes(event?.error)) finish(null);
                    else finish(event?.error === 'not-allowed' ? 'gesture-required' : event?.error || 'speech-failed');
                }
            });
            return state.status !== 'error';
        } catch {
            finish('speech-failed');
            return false;
        }
    }

    function control(owner, expected, next, action) {
        if (state.owner !== owner || state.status !== expected) return false;
        const id = generation;
        try {
            adapter[action]();
            if (id !== generation) return false;
            if (state.status === expected) {
                if (next === 'paused') clearTimeout(timer);
                else armTimeout(playbackLimit, id);
                publish(next, owner);
            }
            return true;
        } catch {
            if (id === generation) stop('speech-failed', owner);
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
            return control(owner, 'speaking', 'paused', 'pause');
        },
        resume(owner) {
            return control(owner, 'paused', 'speaking', 'resume');
        }
    };
}

export const ttsEngine = createTtsEngine();
