import React from 'react'
import { useStore } from '../stores/useStore'
import styles from './Toolbar.module.css'

const TOOLS = [
  {
    id: 'brush',
    label: 'Paintbrush',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M12 19c0 1.1-.9 2-2 2s-2-.9-2-2 .9-2 2-2 2 .9 2 2z"/>
        <path d="M10 17V3l4 2-4 3"/>
      </svg>
    )
  },
  {
    id: 'shape',
    label: 'Shapes',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <rect x="3" y="3" width="7" height="7" rx="1"/>
        <circle cx="17.5" cy="6.5" r="3.5"/>
        <path d="M12 21l-4-7h8z"/>
      </svg>
    )
  },
  {
    id: 'stamp',
    label: 'Stamp',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M4 17v2a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-2"/>
        <rect x="6" y="11" width="12" height="6" rx="1"/>
        <path d="M10 11V7a2 2 0 1 1 4 0v4"/>
      </svg>
    )
  },
  {
    id: 'fill',
    label: 'Bucket Fill',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M19 11l-8-8-8.5 8.5a5.5 5.5 0 0 0 7.78 7.78L19 11z"/>
        <path d="M20 12.5s2 2.5 2 4a2 2 0 0 1-4 0c0-1.5 2-4 2-4z"/>
      </svg>
    )
  },
]

export default function Toolbar() {
  const activeTool = useStore(s => s.activeTool)
  const setActiveTool = useStore(s => s.setActiveTool)

  return (
    <div className={styles.toolbar}>
      <div className={styles.toolGroup}>
        {TOOLS.map(tool => (
          <button
            key={tool.id}
            className={`${styles.toolBtn} ${activeTool === tool.id ? styles.active : ''}`}
            onClick={() => setActiveTool(tool.id)}
            title={tool.label}
          >
            {tool.icon}
            {activeTool === tool.id && (
              <div className={styles.activeIndicator} />
            )}
          </button>
        ))}
      </div>
      <div className={styles.divider} />
      <div className={styles.hint}>
        {TOOLS.find(t => t.id === activeTool)?.label}
      </div>
    </div>
  )
}
