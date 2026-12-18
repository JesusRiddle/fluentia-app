import { useEffect, useRef, useState } from 'react';
import { buildHandsFreeSequence } from '../utils/handsFreeSequence.js';
import { createHandsFreeSession } from '../utils/handsFreeSession.js';

export default function HandsFreeMode({ cards, targetLang, onBack, onStudy }) {
    const [minutes, setMinutes] = useState(10);
    const [recallSeconds, setRecallSeconds] = useState(5);
    const [betweenSeconds, setBetweenSeconds] = useState(2);
    const [includeExamples, setIncludeExamples] = useState(false);
    const [state, setState] = useState({ status: 'ready', index: 0, total: 0 });
    const session = useRef(null);
    useEffect(() => {
        let mounted = true;
        const controller = createHandsFreeSession(undefined, next => {
            if (mounted) setState(next);
        });
        session.current = controller;
        const onVisibility = () => {
            if (document.hidden) controller.pause();
        };
        const onPageHide = () => controller.pause();
        document.addEventListener('visibilitychange', onVisibility);
        window.addEventListener('pagehide', onPageHide);
        return () => {
            document.removeEventListener('visibilitychange', onVisibility);
            window.removeEventListener('pagehide', onPageHide);
            mounted = false;
            controller.stop();
            session.current = null;
        };
    }, [cards, targetLang]);

    const active = ['playing', 'paused'].includes(state.status);
    const start = () => session.current?.start(buildHandsFreeSequence(cards, targetLang, {
        recallSeconds, betweenSeconds, includeExamples
    }), minutes);

    return (
        <main className="view hands-free-view">
            <div className="hands-free-actions">
                <button type="button" className="pill-btn" onClick={onBack}>Volver</button>
                <button type="button" className="pill-btn" onClick={onStudy}>Ir a Flashcards</button>
            </div>
            <h2>Manos libres</h2>
            <p>Escucha y recuerda la traducción durante las pausas. Mantén la pantalla encendida. Al ocultar la aplicación, la sesión se pausa; al cambiar de modo o idioma, se detiene.</p>
            <fieldset disabled={active}>
                <legend>Configurar sesión</legend>
                <label>Duración máxima (minutos)
                    <input type="number" min="1" max="60" value={Number.isFinite(minutes) ? minutes : ''}
                        onChange={e => setMinutes(e.target.valueAsNumber)} />
                </label>
                <label>Pausa para recordar (segundos)
                    <input type="number" min="0" max="60" value={Number.isFinite(recallSeconds) ? recallSeconds : ''}
                        onChange={e => setRecallSeconds(e.target.valueAsNumber)} />
                </label>
                <label>Pausa entre tarjetas (segundos)
                    <input type="number" min="0" max="60" value={Number.isFinite(betweenSeconds) ? betweenSeconds : ''}
                        onChange={e => setBetweenSeconds(e.target.valueAsNumber)} />
                </label>
                <label><input type="checkbox" checked={includeExamples}
                    onChange={e => setIncludeExamples(e.target.checked)} /> Incluir ejemplos</label>
            </fieldset>
            <div role="status">
                {{ ready: 'Lista para iniciar', playing: 'Reproduciendo', paused: 'En pausa',
                    finished: 'Sesión terminada', error: 'No se pudo continuar el audio' }[state.status]}
                {state.total > 0 && <p>Segmentos completados: {state.index} de {state.total}</p>}
                {state.status === 'error' && <p>Comprueba las voces locales o vuelve al estudio textual.</p>}
            </div>
            <div className="hands-free-actions">
                {!active && <button type="button" className="pill-btn" onClick={start}>Iniciar</button>}
                {state.status === 'playing' && <button type="button" className="pill-btn" onClick={() => session.current?.pause()}>Pausar</button>}
                {state.status === 'paused' && <button type="button" className="pill-btn" onClick={() => session.current?.resume()}>Continuar</button>}
                {active && <button type="button" className="pill-btn" onClick={() => session.current?.stop()}>Detener</button>}
            </div>
        </main>
    );
}
