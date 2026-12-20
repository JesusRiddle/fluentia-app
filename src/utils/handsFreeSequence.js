import { TTS_LOCALES } from './ttsEngine.js';

export function buildHandsFreeSequence(cards, targetLang, {
    recallSeconds = 5, betweenSeconds = 2, includeExamples = false
} = {}) {
    const locale = TTS_LOCALES[targetLang];
    if (!locale || targetLang === 'es' || !Array.isArray(cards)) return [];
    const pause = (value, fallback) => Number.isFinite(value)
        ? Math.max(0, Math.min(60, value)) * 1000 : fallback * 1000;
    const validText = value => typeof value === 'string' && value.trim();
    const speech = (text, locale) => ({ type: 'speech', text: text.trim(), locale });
    const wait = ms => ({ type: 'pause', ms });
    const sequence = [];
    for (const card of cards) {
        const translation = card?.translations?.[targetLang];
        if (!validText(card?.es) || !validText(translation)) continue;
        sequence.push({ ...speech(card.es, TTS_LOCALES.es), cardId: card.id, cardStart: true },
            wait(pause(recallSeconds, 5)), speech(translation, locale));
        const example = card.examples?.[targetLang];
        if (includeExamples && validText(example?.text) && validText(example?.es)) {
            sequence.push(speech(example.es, TTS_LOCALES.es),
                wait(pause(recallSeconds, 5)), speech(example.text, locale));
        }
        Object.assign(sequence.at(-1), { cardId: card.id, cardEnd: true });
        sequence.push(wait(pause(betweenSeconds, 2)));
    }
    if (sequence.length) sequence.pop();
    return sequence;
}
