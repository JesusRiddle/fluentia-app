import { useState, useEffect, useRef } from 'react';
import Home from './components/Home';
import StudyMode from './components/StudyMode';
import PracticeMode from './components/PracticeMode';
import HandsFreeMode from './components/HandsFreeMode';
import StudyTimer from './components/StudyTimer';
import SettingsControl from './components/SettingsControl';
import { VoiceNotice } from './components/VoiceControl';
import { readPreference, writePreference } from './utils/browserSafety';
import { ttsEngine } from './utils/ttsEngine';
import { loadContentJson } from './utils/contentJson';
import { loadErrorMessage } from './utils/loadError';
import './index.css';

function App() {
  const [theme, setTheme] = useState(() => {
    try { return JSON.parse(readPreference('fluentia_settings_v1'))?.theme === 'dark' ? 'dark' : 'light'; }
    catch { return 'light'; }
  });
  const [targetLang, setTargetLang] = useState(() => {
    const value = readPreference('fluentia_target_lang');
    return ['en', 'fr', 'it', 'pt', 'de'].includes(value) ? value : 'en';
  });

  // Auto-Play habilitado por defecto.
  const [autoPlay, setAutoPlay] = useState(true);

  const [currentView, setCurrentView] = useState('home');
  const [activeModule, setActiveModule] = useState(null);
  const [initialStudyIndex, setInitialStudyIndex] = useState(0);
  const pending = useRef(null);
  const [loadState, setLoadState] = useState(null);
  const [timerActive, setTimerActive] = useState(false);

  const cancelLoad = () => {
    pending.current?.abort();
    pending.current = null;
    setLoadState(null);
  };

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    writePreference('fluentia_settings_v1', JSON.stringify({ theme }));
  }, [theme]);

  useEffect(() => {
    writePreference('fluentia_target_lang', targetLang);
  }, [targetLang]);

  // Una traducción en la primera tarjeta habilita el módulo completo.
  // Los JSON de cada idioma se publican únicamente cuando están completos.
  const languageAvailable = Boolean(activeModule?.cards?.[0]?.translations?.[targetLang]?.trim());

  useEffect(() => {
    ttsEngine.cancel();
  }, [targetLang]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };

  const navigateTo = (view) => {
    cancelLoad();
    ttsEngine.cancel();
    setCurrentView(view);
  };

  const handleSelectModule = async (module, mode, cardId, signal, expectedVersion) => {
    cancelLoad();
    if (signal?.aborted) return;
    const controller = new AbortController();
    pending.current = controller;
    const abort = () => controller.abort();
    signal?.addEventListener('abort', abort, { once: true });
    const direct = cardId === undefined;
    if (direct) setLoadState({ module, mode, loading: true });
    try {
      const { data } = await loadContentJson(`${import.meta.env.BASE_URL}data/${module.file}`, { signal: controller.signal, expectedVersion });
      if (controller.signal.aborted || pending.current !== controller) return;
      if (!Array.isArray(data.cards) || !data.cards.length) throw new Error('Mazo inválido');
      const index = direct ? 0 : data.cards.findIndex(card => card.id === cardId);
      if (index < 0) throw new Error('Tarjeta no encontrada');
      setInitialStudyIndex(index);
      setActiveModule({ ...data, moduleId: module.id,
        ...((module.level === 'A2' || module.useCatalogTitle) ? { displayTitle: module.title } : {}) });
      setCurrentView(mode);
      setLoadState(null);
      if (!direct) window.scrollTo(0, 0);
    } catch (error) {
      if (controller.signal.aborted || pending.current !== controller) return;
      if (!direct) throw error;
      setLoadState({ module, mode, error: loadErrorMessage('el mazo', error) });
    } finally {
      signal?.removeEventListener('abort', abort);
      if (pending.current === controller) pending.current = null;
    }
  };

  return (
    <>
      <header className="app-header">
        <div className="brand">
          <span className="brand-mark">
            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect x="3" y="3" width="12" height="12" rx="3" fill="currentColor" opacity="0.55" />
              <rect x="9" y="9" width="12" height="12" rx="3" fill="currentColor" />
            </svg>
          </span>
          <div className="brand-copy">
            <h1>FLUENTIA<br /><span>App</span></h1>
          </div>
        </div>
        <div className="header-actions">
          <select
            className="pill-btn header-language"
            aria-label="Idioma objetivo"
            value={targetLang}
            onChange={(e) => { if (e.target.value !== targetLang) { cancelLoad(); setTargetLang(e.target.value); } }}
          >
            <option value="en">🇬🇧 Inglés</option>
            <option value="fr">🇫🇷 Francés</option>
            <option value="it">🇮🇹 Italiano</option>
            <option value="pt">🇧🇷 Portugués</option>
            <option value="de">🇩🇪 Alemán</option>
          </select>

          <label className="auto-play-toggle" title="Auto-Play">
            <input
              type="checkbox"
              aria-label="Auto-Play"
              checked={autoPlay}
              onChange={(e) => setAutoPlay(e.target.checked)}
              style={{ accentColor: 'var(--primary)' }}
            /> <span>Auto-Play</span>
          </label>

          <StudyTimer onActivityChange={setTimerActive} />

          <button onClick={toggleTheme} className="icon-btn" title="Cambiar Tema" aria-label="Cambiar tema claro u oscuro">
            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <SettingsControl targetLang={targetLang} isHome={currentView === 'home'}
            studyIdle={currentView === 'home' && !timerActive && !loadState?.loading} onPrepareUpdate={cancelLoad} />
        </div>
      </header>
      <VoiceNotice />

      {currentView === 'home' && (
        <>
          {loadState && <section className="pwa-load" aria-label="Carga del mazo">
            {loadState.loading ? <p role="status">Cargando {loadState.module.title}…</p> : <>
              <p role="alert">{loadState.error}</p>
              <button className="pill-btn" onClick={() => handleSelectModule(loadState.module, loadState.mode)}>Reintentar mazo</button>
            </>}
            <button className="pill-btn" onClick={cancelLoad}>Cancelar</button>
          </section>}
          <Home onSelectModule={handleSelectModule} targetLang={targetLang} onNavigationChange={cancelLoad} />
        </>
      )}

      {(['study', 'practice', 'hands-free'].includes(currentView)) && activeModule && !languageAvailable && (
        <main className="view" style={{ minHeight: '55vh', display: 'grid', placeItems: 'center', padding: '24px' }}>
          <div role="alert" aria-labelledby="language-unavailable-title" aria-describedby="language-unavailable-description" className="card" style={{ width: '100%', maxWidth: '420px', padding: '28px 22px', textAlign: 'center', display: 'grid', gap: '14px', justifyItems: 'center' }}>
            <span aria-hidden="true" style={{ fontSize: '2.5rem' }}>🌐</span>
            <h2 id="language-unavailable-title" style={{ margin: 0 }}>Idioma no disponible</h2>
            <p id="language-unavailable-description" style={{ margin: 0 }}>Este módulo todavía no está disponible en el idioma seleccionado. Elige otro idioma en el menú superior para continuar.</p>
            <button type="button" className="pill-btn" onClick={() => navigateTo('home')}>← Regresar a temas</button>
          </div>
        </main>
      )}

      {currentView === 'study' && languageAvailable && (
        // Modo de estudio del módulo seleccionado.
        <StudyMode
          key={JSON.stringify([activeModule.moduleId, targetLang])}
          moduleData={activeModule}
          targetLang={targetLang}
          onBack={() => navigateTo('home')}
          autoPlay={autoPlay}
          initialIndex={initialStudyIndex}
        />
      )}

      {currentView === 'hands-free' && languageAvailable && (
        <HandsFreeMode key={JSON.stringify([activeModule.moduleId, targetLang])} moduleData={activeModule} targetLang={targetLang}
          onBack={() => navigateTo('home')} onStudy={() => navigateTo('study')} />
      )}

      {currentView === 'practice' && languageAvailable && (
        <PracticeMode
          key={JSON.stringify([activeModule.moduleId, targetLang])}
          moduleData={activeModule}
          targetLang={targetLang}
          onBack={() => navigateTo('home')}
          onStudy={() => navigateTo('study')}
        />
      )}
    </>
  );
}

export default App;
