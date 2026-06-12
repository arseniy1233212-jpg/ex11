import React from 'react'
import { useStore } from '../stores/useStore'
import styles from './LayersPanel.module.css'

export default function LayersPanel() {
  const layers = useStore(s => s.layers)
  const activeLayerId = useStore(s => s.activeLayerId)
  const setActiveLayer = useStore(s => s.setActiveLayer)
  const addDrawingLayer = useStore(s => s.addDrawingLayer)
  const deleteLayer = useStore(s => s.deleteLayer)
  const moveLayerUp = useStore(s => s.moveLayerUp)
  const moveLayerDown = useStore(s => s.moveLayerDown)
  const toggleLayerVisible = useStore(s => s.toggleLayerVisible)

  return (
    <div className={styles.panel}>
      <div className={styles.header}>
        <span className={styles.title}>Layers</span>
        <button className={styles.addBtn} onClick={addDrawingLayer} title="Add drawing layer">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
        </button>
      </div>

      <div className={styles.list}>
        {layers.map((layer, idx) => (
          <div
            key={layer.id}
            className={`${styles.item} ${activeLayerId === layer.id ? styles.active : ''} ${layer.id === 'background' ? styles.bgLayer : ''}`}
            onClick={() => setActiveLayer(layer.id)}
          >
            <div className={styles.layerThumb} style={{
              background: layer.type === 'background' ? layer.color :
                layer.type === 'shape' ? 'transparent' : 'transparent',
              backgroundImage: layer.type !== 'background' ? 'repeating-conic-gradient(#3333 0% 25%, transparent 0% 50%)' : 'none',
              backgroundSize: '8px 8px'
            }}>
              {layer.type === 'drawing' && (
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="var(--accent-primary)" strokeWidth="1.8">
                  <path d="M12 19c0 1.1-.9 2-2 2s-2-.9-2-2 .9-2 2-2 2 .9 2 2z"/>
                  <path d="M10 17V3l4 2-4 3"/>
                </svg>
              )}
              {layer.type === 'shape' && (
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="var(--accent-secondary)" strokeWidth="1.8">
                  <rect x="3" y="3" width="7" height="7" rx="1"/>
                  <circle cx="17" cy="7" r="4"/>
                </svg>
              )}
              {layer.type === 'background' && (
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="1.8">
                  <rect x="2" y="2" width="20" height="20" rx="2"/>
                </svg>
              )}
            </div>

            <div className={styles.layerInfo}>
              <span className={styles.layerName}>{layer.name}</span>
              <span className={styles.layerMeta}>
                {layer.type === 'background' ? 'BG' :
                 layer.type === 'shape' ? `${layer.shape?.type || ''}` : 'bitmap'}
                {' '}· {layer.width}×{layer.height}
              </span>
            </div>

            <div className={styles.layerActions}>
              <button
                className={`${styles.visBtn} ${!layer.visible ? styles.hidden : ''}`}
                onClick={e => { e.stopPropagation(); toggleLayerVisible(layer.id) }}
                title={layer.visible ? 'Hide' : 'Show'}
              >
                {layer.visible ? (
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                    <circle cx="12" cy="12" r="3"/>
                  </svg>
                ) : (
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/>
                    <line x1="1" y1="1" x2="23" y2="23"/>
                  </svg>
                )}
              </button>

              {layer.id !== 'background' && (
                <>
                  <button className={styles.moveBtn} onClick={e => { e.stopPropagation(); moveLayerUp(layer.id) }} title="Move up">↑</button>
                  <button className={styles.moveBtn} onClick={e => { e.stopPropagation(); moveLayerDown(layer.id) }} title="Move down">↓</button>
                  <button className={styles.delBtn} onClick={e => { e.stopPropagation(); deleteLayer(layer.id) }} title="Delete">
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                    </svg>
                  </button>
                </>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
