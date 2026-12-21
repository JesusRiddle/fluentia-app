import { useRef, useSyncExternalStore } from 'react'
import PwaStatus from './PwaStatus'
import ContentControl from './ContentControl'
import VoiceControl from './VoiceControl'
import InstallControl from './InstallControl'
import { contentBusy, useContentControl } from '../pwa/useContentControl'
import { getUpdateState, subscribeUpdate } from '../pwa/register'

export default function SettingsControl({ targetLang, isHome, studyIdle, onPrepareUpdate }) {
  const dialog = useRef(null)
  const backdropPress = useRef(false)
  const update = useSyncExternalStore(subscribeUpdate, getUpdateState)
  const control = useContentControl()
  const applying = update === 'applying'
  const contentIdle = !contentBusy(control.view.state) && !['checking', 'error', 'unavailable'].includes(control.view.state)
  const attention = update === 'waiting' || update === 'failed' || applying
  const outside = event => {
    if (event.target !== event.currentTarget) return false
    const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect()
    return event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom
  }
  return <>
    <button type="button" className="icon-btn settings-trigger"
      aria-label="Ajustes" aria-haspopup="dialog" aria-controls="app-settings"
      aria-description={attention ? 'Hay información de actualización disponible' : undefined}
      title="Ajustes" onClick={() => dialog.current?.showModal()}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M10 2h4l.6 3 1.7 1 2.9-1 2 3.5-2.3 2v2l2.3 2-2 3.5-2.9-1-1.7 1L14 21h-4l-.6-3-1.7-1-2.9 1-2-3.5 2.3-2v-2l-2.3-2 2-3.5 2.9 1 1.7-1z" />
        <circle cx="12" cy="11.5" r="3" />
      </svg>
      {attention && <span className="settings-indicator" aria-hidden="true" />}
    </button>
    <dialog id="app-settings" className="settings-dialog" ref={dialog} aria-labelledby="settings-title" onCancel={event => { if (applying) event.preventDefault() }}
      onPointerDown={event => { backdropPress.current = outside(event) }}
      onPointerCancel={() => { backdropPress.current = false }}
      onClick={event => {
        const close = backdropPress.current && outside(event)
        backdropPress.current = false
        if (close && !applying) dialog.current?.close()
      }}>
      <div className="settings-heading">
        <h2 id="settings-title">Ajustes</h2>
        <button type="button" className="icon-btn" aria-label="Cerrar ajustes"
          onClick={() => dialog.current?.close()} disabled={applying} autoFocus>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="m6 6 12 12M18 6 6 18" />
          </svg>
        </button>
      </div>
      <div className="settings-body">
        <PwaStatus studyIdle={studyIdle} contentIdle={contentIdle} applying={applying} onPrepareUpdate={onPrepareUpdate} />
        {!applying && <>
          <ContentControl readOnly={!isHome} control={control} />
          <VoiceControl targetLang={targetLang} />
          {isHome && <InstallControl />}
        </>}
      </div>
    </dialog>
  </>
}
