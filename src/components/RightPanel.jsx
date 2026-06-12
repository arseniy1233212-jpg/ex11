import React, { useState, useRef } from 'react'
import { useStore } from '../stores/useStore'
import styles from './RightPanel.module.css'

const PRESET_PALETTE = [
  '#6c63ff','#ff6584','#43e97b','#f97316','#06b6d4','#eab308',
  '#ec4899','#8b5cf6','#14b8a6','#ef4444','#3b82f6','#84cc16',
  '#ffffff','#e2e8f0','#94a3b8','#475569','#1e293b','#000000',
]

const BRUSH_SIZES = [
  { label: 'S', value: 2 },
  { label: 'M', value: 6 },
  { label: 'L', value: 14 },
]

const SHAPES = [
  { id: 'rectangle', label: 'Rect', icon: <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="3" y="5" width="14" height="10" rx="1"/></svg> },
  { id: 'oval',      label: 'Oval', icon: <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8"><ellipse cx="10" cy="10" rx="7" ry="5"/></svg> },
  { id: 'polygon',   label: 'Poly', icon: <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8"><polygon points="10,3 17,7.5 17,12.5 10,17 3,12.5 3,7.5"/></svg> },
  { id: 'star',      label: 'Star', icon: <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8"><polygon points="10,3 11.8,8.2 17.3,8.2 12.9,11.6 14.6,16.8 10,13.3 5.4,16.8 7.1,11.6 2.7,8.2 8.2,8.2"/></svg> },
]

const STAMP_TEMPLATES = ['⭐', '❤️', '🔥', '✦']

function ColorPicker({ label, value, onChange }) {
  const [tab, setTab] = useState('palette') // palette | wheel | recent
  const store = useStore()
  const recentColors = useStore(s => s.recentColors)

  return (
    <div className={styles.colorSection}>
      <div className={styles.sectionHeader}>
        <span className={styles.sectionLabel}>{label}</span>
        <div className={styles.colorPreview} style={{ background: value }}>
          <span className={styles.colorHex}>{value.toUpperCase()}</span>
        </div>
      </div>
      <div className={styles.tabs}>
        {['palette','wheel','recent'].map(t => (
          <button key={t} className={`${styles.tab} ${tab===t?styles.tabActive:''}`} onClick={()=>setTab(t)}>
            {t.charAt(0).toUpperCase()+t.slice(1)}
          </button>
        ))}
      </div>
      {tab === 'palette' && (
        <div className={styles.palette}>
          {PRESET_PALETTE.map(c => (
            <button
              key={c}
              className={styles.swatch}
              style={{ background: c, outline: value === c ? '2px solid var(--accent-primary)' : 'none' }}
              onClick={() => onChange(c)}
            />
          ))}
        </div>
      )}
      {tab === 'wheel' && (
        <div className={styles.wheelWrap}>
          <input type="color" className={styles.wheelInput} value={value} onChange={e => onChange(e.target.value)} />
          <div className={styles.hexInput}>
            <span>#</span>
            <input
              type="text"
              maxLength={6}
              className={styles.hexText}
              value={value.replace('#','')}
              onChange={e => {
                const v = '#'+e.target.value
                if (/^#[0-9a-fA-F]{6}$/.test(v)) onChange(v)
              }}
            />
          </div>
        </div>
      )}
      {tab === 'recent' && (
        <div className={styles.palette}>
          {recentColors.map((c, i) => (
            <button
              key={i}
              className={styles.swatch}
              style={{ background: c, outline: value === c ? '2px solid var(--accent-primary)' : 'none' }}
              onClick={() => onChange(c)}
            />
          ))}
        </div>
      )}
    </div>
  )
}

export default function RightPanel() {
  const activeTool = useStore(s => s.activeTool)
  const brushSize = useStore(s => s.brushSize)
  const brushColor = useStore(s => s.brushColor)
  const fillColor = useStore(s => s.fillColor)
  const setBrushSize = useStore(s => s.setBrushSize)
  const setBrushColor = useStore(s => s.setBrushColor)
  const setFillColor = useStore(s => s.setFillColor)
  const shapeType = useStore(s => s.shapeType)
  const setShapeType = useStore(s => s.setShapeType)
  const polygonSides = useStore(s => s.polygonSides)
  const setPolygonSides = useStore(s => s.setPolygonSides)
  const starPoints = useStore(s => s.starPoints)
  const setStarPoints = useStore(s => s.setStarPoints)
  const starR1 = useStore(s => s.starR1)
  const setStarR1 = useStore(s => s.setStarR1)
  const starR2 = useStore(s => s.starR2)
  const setStarR2 = useStore(s => s.setStarR2)
  const shapeFilled = useStore(s => s.shapeFilled)
  const setShapeFilled = useStore(s => s.setShapeFilled)
  const stampTemplate = useStore(s => s.stampTemplate)
  const setStampTemplate = useStore(s => s.setStampTemplate)
  const setCustomStampImg = useStore(s => s.setCustomStampImg)
  const customStampImg = useStore(s => s.customStampImg)
  const fileRef = useRef()

  const handleCustomStamp = (e) => {
    const file = e.target.files[0]
    if (!file) return
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => setCustomStampImg(img)
    img.src = url
  }

  return (
    <div className={styles.panel}>
      {/* Colors always visible */}
      <div className={styles.section}>
        <ColorPicker label="Brush Color" value={brushColor} onChange={setBrushColor} />
        <ColorPicker label="Fill Color" value={fillColor} onChange={setFillColor} />
      </div>

      {/* Brush size */}
      {(activeTool === 'brush' || activeTool === 'shape' || activeTool === 'stamp') && (
        <div className={styles.section}>
          <div className={styles.sectionTitle}>Brush Size</div>
          <div className={styles.brushSizes}>
            {BRUSH_SIZES.map(b => (
              <button
                key={b.value}
                className={`${styles.brushBtn} ${brushSize === b.value ? styles.brushActive : ''}`}
                onClick={() => setBrushSize(b.value)}
              >
                <div className={styles.brushDot} style={{ width: b.value * 2 + 4, height: b.value * 2 + 4 }} />
                <span>{b.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Shape options */}
      {activeTool === 'shape' && (
        <div className={styles.section}>
          <div className={styles.sectionTitle}>Shape Type</div>
          <div className={styles.shapeGrid}>
            {SHAPES.map(s => (
              <button
                key={s.id}
                className={`${styles.shapeBtn} ${shapeType === s.id ? styles.shapeActive : ''}`}
                onClick={() => setShapeType(s.id)}
              >
                <div className={styles.shapeIcon}>{s.icon}</div>
                <span>{s.label}</span>
              </button>
            ))}
          </div>

          <div className={styles.toggle}>
            <button
              className={`${styles.toggleBtn} ${shapeFilled ? styles.toggleActive : ''}`}
              onClick={() => setShapeFilled(true)}
            >Filled</button>
            <button
              className={`${styles.toggleBtn} ${!shapeFilled ? styles.toggleActive : ''}`}
              onClick={() => setShapeFilled(false)}
            >Outline</button>
          </div>

          {shapeType === 'polygon' && (
            <div className={styles.spinnerRow}>
              <label>Sides</label>
              <input
                type="number"
                className={styles.spinInput}
                min={3}
                value={polygonSides}
                onChange={e => setPolygonSides(Math.max(3, parseInt(e.target.value)||3))}
              />
            </div>
          )}

          {shapeType === 'star' && (
            <>
              <div className={styles.spinnerRow}>
                <label>Points</label>
                <input type="number" className={styles.spinInput} min={3}
                  value={starPoints} onChange={e => setStarPoints(Math.max(3,parseInt(e.target.value)||3))} />
              </div>
              <div className={styles.spinnerRow}>
                <label>R1 (outer)</label>
                <input type="number" className={styles.spinInput} min={10}
                  value={starR1} onChange={e => setStarR1(Math.max(10,parseInt(e.target.value)||10))} />
              </div>
              <div className={styles.spinnerRow}>
                <label>R2 (inner)</label>
                <input type="number" className={styles.spinInput} min={5}
                  value={starR2} onChange={e => setStarR2(Math.max(5,parseInt(e.target.value)||5))} />
              </div>
            </>
          )}
        </div>
      )}

      {/* Stamp options */}
      {activeTool === 'stamp' && (
        <div className={styles.section}>
          <div className={styles.sectionTitle}>Stamp Template</div>
          <div className={styles.stampGrid}>
            {STAMP_TEMPLATES.map((t, i) => (
              <button
                key={i}
                className={`${styles.stampBtn} ${stampTemplate === i ? styles.stampActive : ''}`}
                onClick={() => setStampTemplate(i)}
              >
                {t}
              </button>
            ))}
            <button
              className={`${styles.stampBtn} ${stampTemplate === 4 ? styles.stampActive : ''}`}
              onClick={() => fileRef.current?.click()}
              title="Custom image"
            >
              {customStampImg ? <img src={customStampImg.src} style={{width:24,height:24,objectFit:'contain'}} /> : '+'}
            </button>
          </div>
          <input type="file" accept="image/*" ref={fileRef} style={{display:'none'}} onChange={handleCustomStamp} />
        </div>
      )}
    </div>
  )
}
