import React from 'react'
import { useStore } from '../stores/useStore'
import styles from './Header.module.css'

export default function Header({ onSaveJpeg, onSaveProject, onLoadProject }) {
  const undo = useStore(s => s.undo)
  const redo = useStore(s => s.redo)
  const undoStack = useStore(s => s.undoStack)
  const redoStack = useStore(s => s.redoStack)

  return (
    <header className={styles.header}>
      <div className={styles.left}>
        <div className={styles.logo}>
          <span className={styles.logoIcon}>⬡</span>
          <span className={styles.logoText}>WebDraw</span>
        </div>
        <div className={styles.sep} />
        <div className={styles.undoRedo}>
          <button
            className={styles.undoBtn}
            onClick={undo}
            disabled={undoStack.length === 0}
            title="Undo (Ctrl+Z)"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="9 14 4 9 9 4"/>
              <path d="M20 20v-7a4 4 0 0 0-4-4H4"/>
            </svg>
            <span>Undo</span>
            {undoStack.length > 0 && <span className={styles.badge}>{undoStack.length}</span>}
          </button>
          <button
            className={styles.undoBtn}
            onClick={redo}
            disabled={redoStack.length === 0}
            title="Redo (Ctrl+Y)"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="15 14 20 9 15 4"/>
              <path d="M4 20v-7a4 4 0 0 1 4-4h12"/>
            </svg>
            <span>Redo</span>
          </button>
        </div>
      </div>

      <div className={styles.right}>
        <button className={styles.actionBtn} onClick={onLoadProject}>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
            <polyline points="17 8 12 3 7 8"/>
            <line x1="12" y1="3" x2="12" y2="15"/>
          </svg>
          Open .sdp
        </button>
        <button className={styles.actionBtn} onClick={onSaveProject}>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/>
            <polyline points="17 21 17 13 7 13 7 21"/>
            <polyline points="7 3 7 8 15 8"/>
          </svg>
          Save .sdp
        </button>
        <button className={styles.exportBtn} onClick={onSaveJpeg}>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
            <polyline points="7 10 12 15 17 10"/>
            <line x1="12" y1="15" x2="12" y2="3"/>
          </svg>
          Export JPEG
        </button>
      </div>
    </header>
  )
}
