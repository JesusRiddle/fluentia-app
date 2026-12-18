import { useEffect, useState, useSyncExternalStore } from 'react';
import { ttsEngine, TTS_LOCALES } from '../utils/ttsEngine';

const errors = {
    'api-unavailable': 'Pronunciación no disponible en este navegador.',
    'local-voice-unavailable': 'No hay una voz local compatible.',
    'gesture-required': 'El navegador requiere una interacción. Pulsa el botón de audio para reintentar.',
    timeout: 'La reproducción no respondió a tiempo. Pulsa el botón de audio para reintentar.'
};

export default function VoiceControl({ targetLang }) {
    const [revision, refresh] = useState(0);
    const [language, setLanguage] = useState('');
    const speech = useSyncExternalStore(ttsEngine.subscribe, ttsEngine.getState);
    useEffect(() => ttsEngine.subscribeVoices(() => refresh(n => n + 1)), []);
    const locale = TTS_LOCALES[language || targetLang];
    const { local, other } = ttsEngine.getVoiceAvailability(locale);
    const preferred = ttsEngine.getPreferredVoice(locale);
    const selected = local.findIndex(voice => preferred &&
        voice.voiceURI === preferred.voiceURI && voice.lang === preferred.lang && voice.name === preferred.name);
    const message = !ttsEngine.available ? errors['api-unavailable']
        : !local.length ? (other.length ? 'Solo hay voces no locales para este idioma.' : 'No se detectan voces locales para este idioma.')
        : 'Voces locales detectadas; el funcionamiento sin internet depende del dispositivo.';

    return (
        <section className="pwa-status" aria-label="Pronunciación">
            <details>
                <summary>Voces y pronunciación</summary>
                <label>Idioma de voz{' '}
                    <select value={language || targetLang} onChange={event => setLanguage(event.target.value)}>
                        <option value="es">Español</option>
                        <option value="en">Inglés</option>
                        <option value="fr">Francés</option>
                        <option value="it">Italiano</option>
                        <option value="pt">Portugués</option>
                        <option value="de">Alemán</option>
                    </select>
                </label>{' '}
                <label>Voz local{' '}
                    <select value={selected < 0 ? '' : String(selected)} disabled={!local.length}
                        onChange={event => {
                            ttsEngine.setPreferredVoice(locale, event.target.value === '' ? null : local[Number(event.target.value)]);
                            refresh(n => n + 1);
                        }}>
                        <option value="">Automática</option>
                        {local.map((voice, index) => <option key={index} value={String(index)}>{voice.name} ({voice.lang})</option>)}
                    </select>
                </label>{' '}
                <button type="button" className="pill-btn" onClick={() => refresh(n => n + 1)}>Actualizar voces</button>
                <p role="status" data-voice-revision={revision}>{message}</p>
                {!local.length && <p>Revisa las voces instaladas en los ajustes de síntesis de voz del dispositivo. Puedes continuar estudiando con texto.</p>}
            </details>
            {!ttsEngine.available && <p role="status">{errors['api-unavailable']}</p>}
            {speech.status === 'error' && ttsEngine.available && <p role="status">
                {errors[speech.error] || 'No se pudo reproducir el audio. Pulsa el botón de audio para reintentar.'}
            </p>}
        </section>
    );
}
