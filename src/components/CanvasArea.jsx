import React, { useRef, useEffect, useState, useCallback } from 'react'
import { useStore } from '../stores/useStore'
import { floodFill, STAMP_DRAWERS, drawShape } from '../utils/drawingUtils'
import styles from './CanvasArea.module.css'

const HANDLE_SIZE = 12

export default function CanvasArea() {
  const store = useStore()
  const {
    layers, canvasWidth, canvasHeight,
    activeTool, brushSize, brushColor, fillColor,
    shapeType, polygonSides, starPoints, starR1, starR2, shapeFilled,
    stampTemplate, customStampImg,
    activeLayerId, setActiveLayer, addShapeLayer, updateLayerGeometry,
    registerLayerCanvas, pushUndo,
    setCanvasSize,
  } = store

  const containerRef = useRef()
  const overlayRef = useRef()      // for preview/interaction
  const canvasRefs = useRef({})    // layer.id -> canvas element
  const isDrawing = useRef(false)
  const lastPos = useRef(null)
  const shiftHeld = useRef(false)
  const ctrlHeld = useRef(false)
  const drawStart = useRef(null)
  const isDraggingLayer = useRef(false)
  const isResizingLayer = useRef(null) // 'tl'|'tr'|'bl'|'br' or null
  const isResizingCanvas = useRef(false)
  const layerDragStart = useRef(null)
  const [previewShape, setPreviewShape] = useState(null)
  const [layerHandles, setLayerHandles] = useState(null)

  const activeLayer = layers.find(l => l.id === activeLayerId)

  // Register canvases
  useEffect(() => {
    layers.forEach(layer => {
      if ((layer.type === 'drawing' || layer.type === 'background') && canvasRefs.current[layer.id]) {
        if (!layer.canvas) {
          registerLayerCanvas(layer.id, canvasRefs.current[layer.id])
          // Init background
          if (layer.type === 'background') {
            const ctx = canvasRefs.current[layer.id].getContext('2d')
            ctx.fillStyle = layer.color
            ctx.fillRect(0, 0, layer.width, layer.height)
          }
        }
      }
    })
  }, [layers])

  // Keyboard
  useEffect(() => {
    const down = (e) => {
      if (e.key === 'Shift') shiftHeld.current = true
      if (e.key === 'Control') ctrlHeld.current = true
      if (e.ctrlKey && e.key === 'z') { e.preventDefault(); store.undo() }
      if (e.ctrlKey && (e.key === 'y' || (e.shiftKey && e.key === 'Z'))) { e.preventDefault(); store.redo() }
    }
    const up = (e) => {
      if (e.key === 'Shift') shiftHeld.current = false
      if (e.key === 'Control') ctrlHeld.current = false
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up) }
  }, [])

  // Canvas resize handle (bottom-right)
  const canvasResizePos = useRef(null)

  const getCanvasPos = (e) => {
    const rect = containerRef.current?.getBoundingClientRect()
    if (!rect) return { x: 0, y: 0 }
    return {
      x: Math.round(e.clientX - rect.left),
      y: Math.round(e.clientY - rect.top),
    }
  }

  const saveSnapshot = () => {
    const snapshots = {}
    layers.forEach(l => {
      if (l.canvas) {
        const c = document.createElement('canvas')
        c.width = l.canvas.width; c.height = l.canvas.height
        c.getContext('2d').drawImage(l.canvas, 0, 0)
        snapshots[l.id] = { canvas: c, x: l.x, y: l.y, w: l.width, h: l.height }
      }
    })
    return snapshots
  }

  const getOverlayCtx = () => overlayRef.current?.getContext('2d')
  const clearOverlay = () => {
    const ctx = getOverlayCtx()
    if (ctx) ctx.clearRect(0, 0, canvasWidth, canvasHeight)
  }

  const onMouseDown = (e) => {
    if (e.button !== 0) return
    const pos = getCanvasPos(e)

    // Canvas resize handle
    const cx = canvasWidth, cy = canvasHeight
    if (pos.x >= cx - 8 && pos.x <= cx + 8 && pos.y >= cy - 8 && pos.y <= cy + 8) {
      isResizingCanvas.current = true
      canvasResizePos.current = pos
      return
    }

    // Layer handle drag
    if (activeLayer && activeLayer.id !== 'background') {
      const handle = getHandleAt(pos, activeLayer)
      if (handle) {
        isResizingLayer.current = handle
        layerDragStart.current = { pos, layer: { ...activeLayer } }
        return
      }
    }

    // Ctrl + drag = move layer
    if (ctrlHeld.current && activeLayer && activeLayer.id !== 'background') {
      isDraggingLayer.current = true
      layerDragStart.current = { pos, layer: { ...activeLayer } }
      return
    }

    if (!activeLayer) return
    const layerPos = { x: pos.x - activeLayer.x, y: pos.y - activeLayer.y }

    if (activeTool === 'brush' && activeLayer.type === 'drawing') {
      isDrawing.current = true
      lastPos.current = layerPos
      drawStart.current = layerPos
      pushUndo(saveSnapshot())
      paintBrush(layerPos, layerPos)
    }

    if (activeTool === 'shape') {
      isDrawing.current = true
      drawStart.current = pos
    }

    if (activeTool === 'fill' && activeLayer.type === 'drawing') {
      const canvas = canvasRefs.current[activeLayer.id]
      if (!canvas) return
      const ctx = canvas.getContext('2d')
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
      pushUndo(saveSnapshot())
      const filled = floodFill(imageData, layerPos.x, layerPos.y, fillColor)
      ctx.putImageData(filled, 0, 0)
    }

    if (activeTool === 'stamp' && activeLayer.type === 'drawing') {
      isDrawing.current = true
      pushUndo(saveSnapshot())
      applyStamp(layerPos)
    }
  }

  const onMouseMove = (e) => {
    const pos = getCanvasPos(e)

    // Canvas resize
    if (isResizingCanvas.current) {
      const newW = Math.max(200, pos.x)
      const newH = Math.max(200, pos.y)
      setCanvasSize(newW, newH)
      return
    }

    // Layer resize
    if (isResizingLayer.current && layerDragStart.current) {
      const { pos: startPos, layer: startLayer } = layerDragStart.current
      const dx = pos.x - startPos.x
      const dy = pos.y - startPos.y
      let { x, y, width, height } = startLayer
      const handle = isResizingLayer.current

      if (handle.includes('r')) width = Math.max(10, startLayer.width + dx)
      if (handle.includes('l')) { x = startLayer.x + dx; width = Math.max(10, startLayer.width - dx) }
      if (handle.includes('b')) height = Math.max(10, startLayer.height + dy)
      if (handle.includes('t')) { y = startLayer.y + dy; height = Math.max(10, startLayer.height - dy) }

      if (shiftHeld.current) {
        const ratio = startLayer.width / startLayer.height
        if (handle.includes('r') || handle.includes('l')) height = width / ratio
        else width = height * ratio
      }

      // Clamp to canvas
      x = Math.max(0, Math.min(canvasWidth - 10, x))
      y = Math.max(0, Math.min(canvasHeight - 10, y))
      width = Math.min(canvasWidth - x, width)
      height = Math.min(canvasHeight - y, height)

      updateLayerGeometry(activeLayerId, x, y, width, height)

      // Scale canvas content
      if (activeLayer?.type === 'drawing') {
        const canvas = canvasRefs.current[activeLayerId]
        if (canvas) {
          const tempCanvas = document.createElement('canvas')
          tempCanvas.width = width; tempCanvas.height = height
          tempCanvas.getContext('2d').drawImage(canvas, 0, 0, canvas.width, canvas.height, 0, 0, width, height)
          canvas.width = width; canvas.height = height
          canvas.getContext('2d').drawImage(tempCanvas, 0, 0)
        }
      }
      return
    }

    // Layer move
    if (isDraggingLayer.current && layerDragStart.current) {
      const { pos: startPos, layer: startLayer } = layerDragStart.current
      let nx = startLayer.x + (pos.x - startPos.x)
      let ny = startLayer.y + (pos.y - startPos.y)
      nx = Math.max(0, Math.min(canvasWidth - activeLayer.width, nx))
      ny = Math.max(0, Math.min(canvasHeight - activeLayer.height, ny))
      updateLayerGeometry(activeLayerId, nx, ny, activeLayer.width, activeLayer.height)
      return
    }

    if (!activeLayer) return
    const layerPos = { x: pos.x - activeLayer.x, y: pos.y - activeLayer.y }

    if (isDrawing.current) {
      if (activeTool === 'brush' && activeLayer.type === 'drawing') {
        let target = layerPos
        if (shiftHeld.current && lastPos.current) {
          const dx = Math.abs(layerPos.x - drawStart.current.x)
          const dy = Math.abs(layerPos.y - drawStart.current.y)
          if (dx > dy) target = { x: layerPos.x, y: drawStart.current.y }
          else target = { x: drawStart.current.x, y: layerPos.y }
        }
        paintBrush(lastPos.current, target)
        lastPos.current = target
      }

      if (activeTool === 'shape') {
        renderShapePreview(drawStart.current, pos)
      }

      if (activeTool === 'stamp' && activeLayer.type === 'drawing') {
        applyStamp(layerPos)
      }
    } else {
      // Stamp hover preview
      if (activeTool === 'stamp') {
        clearOverlay()
        const ctx = getOverlayCtx()
        if (ctx) {
          ctx.globalAlpha = 0.6
          applyStampToCtx(ctx, layerPos)
          ctx.globalAlpha = 1
        }
      }
    }
  }

  const onMouseUp = (e) => {
    const pos = getCanvasPos(e)

    if (isResizingCanvas.current) {
      isResizingCanvas.current = false
      return
    }

    if (isResizingLayer.current) {
      isResizingLayer.current = null
      layerDragStart.current = null
      return
    }

    if (isDraggingLayer.current) {
      isDraggingLayer.current = false
      layerDragStart.current = null
      return
    }

    if (isDrawing.current && activeTool === 'shape') {
      finalizeShape(drawStart.current, pos)
    }

    isDrawing.current = false
    clearOverlay()
  }

  const paintBrush = (from, to) => {
    if (!activeLayer || !activeLayer.canvas) return
    const ctx = activeLayer.canvas.getContext('2d')
    ctx.strokeStyle = brushColor
    ctx.lineWidth = brushSize
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.beginPath()
    ctx.moveTo(from.x, from.y)
    ctx.lineTo(to.x, to.y)
    ctx.stroke()
  }

  const renderShapePreview = (start, end) => {
    clearOverlay()
    const ctx = getOverlayCtx()
    if (!ctx) return
    const x = Math.min(start.x, end.x)
    const y = Math.min(start.y, end.y)
    let w = Math.abs(end.x - start.x)
    let h = Math.abs(end.y - start.y)

    if (shiftHeld.current) {
      const s = Math.min(w, h)
      w = s; h = s
    }

    ctx.setLineDash([4, 4])
    ctx.strokeStyle = brushColor
    ctx.lineWidth = 1
    ctx.strokeRect(x, y, w, h)
    ctx.setLineDash([])

    drawShape(ctx, shapeType, x, y, w, h, {
      fill: shapeFilled ? fillColor : 'transparent',
      stroke: brushColor,
      strokeWidth: brushSize,
      polygonSides, starPoints, starR1, starR2,
    })
  }

  const finalizeShape = (start, end) => {
    let x = Math.min(start.x, end.x)
    let y = Math.min(start.y, end.y)
    let w = Math.abs(end.x - start.x)
    let h = Math.abs(end.y - start.y)

    if (shiftHeld.current) {
      const s = Math.min(w, h)
      w = s; h = s
    }

    if (w < 4 || h < 4) return

    const shapeData = {
      type: shapeType,
      fill: shapeFilled ? fillColor : 'none',
      stroke: brushColor,
      strokeWidth: brushSize,
      polygonSides, starPoints,
      starR1: Math.min(starR1, w/2 * 0.9),
      starR2: Math.min(starR2, h/2 * 0.45),
    }

    pushUndo(saveSnapshot())
    addShapeLayer(shapeData, x, y, w, h)
  }

  const applyStamp = (pos) => {
    const canvas = canvasRefs.current[activeLayer?.id]
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    applyStampToCtx(ctx, pos)
  }

  const applyStampToCtx = (ctx, pos) => {
    const size = brushSize * 4
    if (stampTemplate === 4 && customStampImg) {
      ctx.drawImage(customStampImg, pos.x - size/2, pos.y - size/2, size, size)
    } else if (STAMP_DRAWERS[stampTemplate]) {
      STAMP_DRAWERS[stampTemplate](ctx, pos.x, pos.y, size/2)
    }
  }

  const getHandleAt = (pos, layer) => {
    const handles = [
      { id: 'tl', x: layer.x, y: layer.y },
      { id: 'tr', x: layer.x + layer.width, y: layer.y },
      { id: 'bl', x: layer.x, y: layer.y + layer.height },
      { id: 'br', x: layer.x + layer.width, y: layer.y + layer.height },
    ]
    for (const h of handles) {
      if (Math.abs(pos.x - h.x) <= HANDLE_SIZE/2 + 2 && Math.abs(pos.y - h.y) <= HANDLE_SIZE/2 + 2) {
        return h.id
      }
    }
    return null
  }

  const renderLayerContent = (layer) => {
    if (layer.type === 'drawing' || layer.type === 'background') {
      return (
        <canvas
          key={layer.id}
          ref={el => { if (el) { canvasRefs.current[layer.id] = el; if (!layer.canvas) registerLayerCanvas(layer.id, el) } }}
          width={layer.width}
          height={layer.height}
          style={{
            position: 'absolute',
            left: layer.x,
            top: layer.y,
            display: layer.visible ? 'block' : 'none',
            imageRendering: 'pixelated',
          }}
        />
      )
    }
    if (layer.type === 'shape' && layer.shape) {
      const s = layer.shape
      const svgContent = renderShapeSVG(s, layer.width, layer.height)
      return (
        <svg
          key={layer.id}
          width={layer.width}
          height={layer.height}
          viewBox={`0 0 ${layer.width} ${layer.height}`}
          style={{
            position: 'absolute',
            left: layer.x,
            top: layer.y,
            display: layer.visible ? 'block' : 'none',
            overflow: 'visible',
          }}
          dangerouslySetInnerHTML={{ __html: svgContent }}
        />
      )
    }
    return null
  }

  const renderShapeSVG = (shape, w, h) => {
    const { type, fill, stroke, strokeWidth = 2, polygonSides: ps = 5, starPoints: sp = 5, starR1: sr1, starR2: sr2 } = shape
    const cx = w/2, cy = h/2
    const fillAttr = fill && fill !== 'none' ? fill : 'none'
    const strokeAttr = stroke || 'transparent'

    let path = ''
    if (type === 'rectangle') {
      path = `<rect x="0" y="0" width="${w}" height="${h}" fill="${fillAttr}" stroke="${strokeAttr}" stroke-width="${strokeWidth}"/>`
    } else if (type === 'oval') {
      path = `<ellipse cx="${cx}" cy="${cy}" rx="${cx}" ry="${cy}" fill="${fillAttr}" stroke="${strokeAttr}" stroke-width="${strokeWidth}"/>`
    } else if (type === 'polygon') {
      const r = Math.min(w,h)/2
      const step = (Math.PI*2)/ps
      const pts = Array.from({length:ps}, (_,i) => {
        const a = -Math.PI/2 + i*step
        return `${cx+r*Math.cos(a)},${cy+r*Math.sin(a)}`
      }).join(' ')
      path = `<polygon points="${pts}" fill="${fillAttr}" stroke="${strokeAttr}" stroke-width="${strokeWidth}"/>`
    } else if (type === 'star') {
      const r1 = sr1 || cx*0.9, r2 = sr2 || cx*0.45
      const astep = Math.PI/sp
      const pts = Array.from({length:sp*2}, (_,i) => {
        const r = i%2===0?r1:r2
        const a = i*astep - Math.PI/2
        return `${cx+r*Math.cos(a)},${cy+r*Math.sin(a)}`
      }).join(' ')
      path = `<polygon points="${pts}" fill="${fillAttr}" stroke="${strokeAttr}" stroke-width="${strokeWidth}"/>`
    }
    return path
  }

  // Active layer handles
  const renderHandles = () => {
    if (!activeLayer || activeLayer.id === 'background') return null
    const { x, y, width, height } = activeLayer
    const handles = [
      { id: 'tl', cx: x, cy: y },
      { id: 'tr', cx: x+width, cy: y },
      { id: 'bl', cx: x, cy: y+height },
      { id: 'br', cx: x+width, cy: y+height },
    ]

    return (
      <>
        {/* Layer border */}
        <div style={{
          position: 'absolute',
          left: x, top: y, width, height,
          border: '1px dashed rgba(108,99,255,0.5)',
          pointerEvents: 'none',
        }} />
        {handles.map(h => (
          <div
            key={h.id}
            style={{
              position: 'absolute',
              left: h.cx - HANDLE_SIZE/2,
              top: h.cy - HANDLE_SIZE/2,
              width: HANDLE_SIZE,
              height: HANDLE_SIZE,
              background: 'var(--accent-primary)',
              border: '2px solid white',
              borderRadius: '3px',
              cursor: h.id === 'br' ? 'se-resize' : h.id === 'bl' ? 'sw-resize' : h.id === 'tr' ? 'ne-resize' : 'nw-resize',
              boxShadow: '0 0 6px var(--accent-primary)',
              zIndex: 10,
            }}
          />
        ))}
      </>
    )
  }

  const getCursor = () => {
    if (ctrlHeld.current) return 'move'
    if (activeTool === 'brush') return 'crosshair'
    if (activeTool === 'fill') return 'cell'
    if (activeTool === 'shape') return 'crosshair'
    if (activeTool === 'stamp') return 'copy'
    return 'default'
  }

  return (
    <div className={styles.canvasWrapper}>
      <div
        ref={containerRef}
        className={styles.canvasContainer}
        style={{ width: canvasWidth, height: canvasHeight, cursor: getCursor() }}
        onMouseDown={onMouseDown}
        onMouseMove={onMouseMove}
        onMouseUp={onMouseUp}
        onMouseLeave={onMouseUp}
      >
        {/* Render layers bottom to top (reversed) */}
        {[...layers].reverse().map(layer => renderLayerContent(layer))}

        {/* Overlay canvas for previews */}
        <canvas
          ref={overlayRef}
          width={canvasWidth}
          height={canvasHeight}
          style={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none', zIndex: 50 }}
        />

        {/* Layer handles */}
        <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 20 }}>
          {renderHandles()}
        </div>

        {/* Canvas resize handle */}
        <div
          className={styles.canvasResizeHandle}
          style={{ left: canvasWidth - 8, top: canvasHeight - 8 }}
          title="Resize canvas"
        />
      </div>
    </div>
  )
}
