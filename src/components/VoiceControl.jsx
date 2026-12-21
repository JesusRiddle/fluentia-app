import { useEffect, useState, useSyncExternalStore } from 'react';
import { ttsEngine, TTS_LOCALES } from '../utils/ttsEngine';

const errors = {
    'api-unavailable': 'Pronunciación no disponible en este navegador.',
    'local-voice-unavailable': 'No hay una voz local compatible.',
    'gesture-required': 'El navegador requiere una interacción. Pulsa el botón de audio para reintentar.',
    timeout: 'La reproducción no respondió a tiempo. Pulsa el botón de audio para reintentar.'
};

function voiceLabel(voice, voices) {
    let label = voice.name;
    try {
        label = new Intl.DisplayNames('es', { type: 'language' }).of(voice.lang.replaceAll('_', '-')) || label;
        label = label.charAt(0).toUpperCase() + label.slice(1);
    } catch { /* fallback to the device's display name */ }
    const sameLocale = voices.filter(item => item.lang.replaceAll('_', '-').toLowerCase() === voice.lang.replaceAll('_', '-').toLowerCase());
    return sameLocale.length > 1 ? `${label} · ${voice.name}` : label;
}

export default function VoiceControl({ targetLang }) {
    const [, refresh] = useState(0);
    const [language, setLanguage] = useState('');
    useEffect(() => ttsEngine.subscribeVoices(() => refresh(n => n + 1)), []);
    const locale = TTS_LOCALES[language || targetLang];
    const { local } = ttsEngine.getVoiceAvailability(locale);
    const preferred = ttsEngine.getPreferredVoice(locale);
    const selected = local.findIndex(voice => preferred &&
        voice.voiceURI === preferred.voiceURI && voice.lang === preferred.lang && voice.name === preferred.name);
    const message = local.length ? 'Voz local detectada' : 'Instala una voz en los ajustes de tu dispositivo.';

    return (
        <section className="settings-voice" aria-label="Pronunciación">
            {ttsEngine.available && <div className="voice-settings">
                <h3><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3zM16 9a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12"/></svg>Voces y pronunciación</h3>
                <div className="voice-fields">
                    <label>Idioma{' '}
                        <select aria-label="Idioma" value={language || targetLang} onChange={event => setLanguage(event.target.value)}>
                            <option value="es">Español (manos libres)</option>
                            <option value="en">Inglés</option>
                            <option value="fr">Francés</option>
                            <option value="it">Italiano</option>
                            <option value="pt">Portugués</option>
                            <option value="de">Alemán</option>
                        </select>
                    </label>
                    <label>Voz{' '}
                        <select aria-label="Voz" value={selected < 0 ? '' : String(selected)} disabled={!ttsEngine.available}
                            onChange={event => {
                                ttsEngine.setPreferredVoice(locale, event.target.value === '' ? null : local[Number(event.target.value)]);
                                refresh(n => n + 1);
                            }}>
                            <option value="">Automática</option>
                            {local.map((voice, index) => <option key={index} value={String(index)}>{voiceLabel(voice, local)}</option>)}
                        </select>
                    </label>
                </div>
                <div className="voice-footer">
                    <p className={local.length ? 'settings-success settings-detail' : 'settings-detail'} role="status">{message}</p>
                    <button type="button" className="pill-btn content-primary" onClick={() => refresh(n => n + 1)}>Detectar voces</button>
                </div>
            </div>}
            {!ttsEngine.available && <p className="settings-detail">Este navegador no permite la pronunciación.</p>}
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
