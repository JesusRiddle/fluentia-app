import { useEffect, useState, useSyncExternalStore } from 'react';
import { ttsEngine, TTS_LOCALES } from '../utils/ttsEngine';

const errors = {
    'api-unavailable': 'Pronunciación no disponible en este navegador.',
    'local-voice-unavailable': 'No hay una voz local compatible.',
    'gesture-required': 'El navegador requiere una interacción. Pulsa el botón de audio para reintentar.',
    timeout: 'La reproducción no respondió a tiempo. Pulsa el botón de audio para reintentar.'
};

export default function VoiceControl({ targetLang }) {
    const [, refresh] = useState(0);
    const [language, setLanguage] = useState('');
    useEffect(() => ttsEngine.subscribeVoices(() => refresh(n => n + 1)), []);
    const locale = TTS_LOCALES[language || targetLang];
    const { local, other } = ttsEngine.getVoiceAvailability(locale);
    const preferred = ttsEngine.getPreferredVoice(locale);
    const selected = local.findIndex(voice => preferred &&
        voice.voiceURI === preferred.voiceURI && voice.lang === preferred.lang && voice.name === preferred.name);
    const message = !local.length ? (other.length ? 'Solo hay voces no locales para este idioma.' : 'No se detectan voces locales para este idioma.')
        : 'Voces locales detectadas; el funcionamiento sin internet depende del dispositivo.';

    return (
        <section className="pwa-status" aria-label="Pronunciación">
            {ttsEngine.available && <div className="voice-settings">
                <h3>Voces y pronunciación</h3>
                <label>Idioma de voz{' '}
                    <select value={language || targetLang} onChange={event => setLanguage(event.target.value)}>
                        <option value="es">Español (manos libres)</option>
                        <option value="en">Inglés</option>
                        <option value="fr">Francés</option>
                        <option value="it">Italiano</option>
                        <option value="pt">Portugués</option>
                        <option value="de">Alemán</option>
                    </select>
                </label>{' '}
                <label>Voz local{' '}
                    <select value={selected < 0 ? '' : String(selected)} disabled={!ttsEngine.available}
                        onChange={event => {
                            ttsEngine.setPreferredVoice(locale, event.target.value === '' ? null : local[Number(event.target.value)]);
                            refresh(n => n + 1);
                        }}>
                        <option value="">Automática</option>
                        {local.map((voice, index) => <option key={index} value={String(index)}>{voice.name} ({voice.lang})</option>)}
                    </select>
                </label>{' '}
                <button type="button" className="pill-btn" onClick={() => refresh(n => n + 1)}>Actualizar voces</button>
                <p role="status">{message}</p>
                {!local.length && <p>Revisa las voces instaladas en los ajustes de síntesis de voz del dispositivo. Puedes continuar estudiando con texto.</p>}
            </div>}
            {!ttsEngine.available && <p>La síntesis de voz no está disponible.</p>}
        </section>
    );
}

export function VoiceNotice() {
    const speech = useSyncExternalStore(ttsEngine.subscribe, ttsEngine.getState);
    const message = !ttsEngine.available ? errors['api-unavailable'] : speech.status === 'error'
        ? errors[speech.error] || 'No se pudo reproducir el audio. Pulsa el botón de audio para reintentar.'
        : null;
    return message && <p className="pwa-status" role="status">{message}</p>;
}
