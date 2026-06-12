import React, { useState } from 'react'
import { useStore } from '../stores/useStore'
import styles from './SetupModal.module.css'

export default function SetupModal() {
  const initCanvas = useStore(s => s.initCanvas)
  const [width, setWidth] = useState(800)
  const [height, setHeight] = useState(600)
  const [bg, setBg] = useState('#ffffff')

  const handleCreate = () => {
    const w = Math.max(100, Math.min(4000, parseInt(width) || 800))
    const h = Math.max(100, Math.min(4000, parseInt(height) || 600))
    initCanvas(w, h, bg)
  }

  return (
    <div className={styles.overlay}>
      <div className={styles.modal}>
        <div className={styles.glow} />
        <div className={styles.header}>
          <div className={styles.logo}>
            <span className={styles.logoIcon}>⬡</span>
            <h1 className={styles.logoText}>WebDraw</h1>
          </div>
          <p className={styles.sub}>Professional Canvas Editor</p>
        </div>

        <div className={styles.form}>
          <div className={styles.row}>
            <label className={styles.label}>Canvas Width</label>
            <div className={styles.inputGroup}>
              <input
                className={styles.input}
                type="number"
                value={width}
                onChange={e => setWidth(e.target.value)}
                min={100} max={4000}
              />
              <span className={styles.unit}>px</span>
            </div>
          </div>

          <div className={styles.divider}>×</div>

          <div className={styles.row}>
            <label className={styles.label}>Canvas Height</label>
            <div className={styles.inputGroup}>
              <input
                className={styles.input}
                type="number"
                value={height}
                onChange={e => setHeight(e.target.value)}
                min={100} max={4000}
              />
              <span className={styles.unit}>px</span>
            </div>
          </div>

          <div className={styles.sep} />

          <div className={styles.row}>
            <label className={styles.label}>Background Color</label>
            <div className={styles.colorRow}>
              <input
                className={styles.colorInput}
                type="color"
                value={bg}
                onChange={e => setBg(e.target.value)}
              />
              <span className={styles.colorHex}>{bg.toUpperCase()}</span>
              <div className={styles.presetColors}>
                {['#ffffff', '#000000', '#1a1a2e', '#f0f0ff', '#fef3c7'].map(c => (
                  <button
                    key={c}
                    className={styles.preset}
                    style={{ background: c, outline: bg === c ? '2px solid #6c63ff' : 'none' }}
                    onClick={() => setBg(c)}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className={styles.preview}>
            <span className={styles.previewLabel}>Preview</span>
            <div
              className={styles.previewBox}
              style={{ background: bg }}
            >
              <span className={styles.previewDims}>{width} × {height}</span>
            </div>
          </div>

          <button className={styles.createBtn} onClick={handleCreate}>
            <span>Create Canvas</span>
            <span className={styles.arrow}>→</span>
          </button>
        </div>
      </div>
    </div>
  )
}
