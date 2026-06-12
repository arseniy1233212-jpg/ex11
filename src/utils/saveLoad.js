import { getTimestamp } from './drawingUtils'

export function saveJpeg(layers, canvasWidth, canvasHeight, bgColor) {
  const merged = document.createElement('canvas')
  merged.width = canvasWidth
  merged.height = canvasHeight
  const ctx = merged.getContext('2d')

  // Fill background
  ctx.fillStyle = bgColor
  ctx.fillRect(0, 0, canvasWidth, canvasHeight)

  // Draw layers bottom to top (reversed)
  const reversed = [...layers].reverse()
  for (const layer of reversed) {
    if (!layer.visible) continue
    if (layer.type === 'background') continue // already filled

    ctx.save()
    if (layer.type === 'drawing' && layer.canvas) {
      ctx.drawImage(layer.canvas, layer.x, layer.y)
    } else if (layer.type === 'shape' && layer.shape) {
      drawShapeOnCtx(ctx, layer)
    }
    ctx.restore()
  }

  const link = document.createElement('a')
  link.download = `${getTimestamp()}.jpg`
  link.href = merged.toDataURL('image/jpeg', 0.95)
  link.click()
}

function drawShapeOnCtx(ctx, layer) {
  const { shape, x, y, width, height } = layer
  if (!shape) return
  const { type, fill, stroke, strokeWidth = 2, polygonSides, starPoints, starR1, starR2 } = shape

  ctx.save()
  ctx.translate(x, y)

  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = strokeWidth }
  if (fill && fill !== 'none') ctx.fillStyle = fill

  ctx.beginPath()

  if (type === 'rectangle') {
    ctx.rect(0, 0, width, height)
  } else if (type === 'oval') {
    ctx.ellipse(width/2, height/2, width/2, height/2, 0, 0, Math.PI*2)
  } else if (type === 'polygon') {
    const r = Math.min(width,height)/2
    const step = (Math.PI*2)/polygonSides
    const start = -Math.PI/2
    ctx.moveTo(width/2 + r*Math.cos(start), height/2 + r*Math.sin(start))
    for (let i=1; i<=polygonSides; i++) {
      const a = start + i*step
      ctx.lineTo(width/2 + r*Math.cos(a), height/2 + r*Math.sin(a))
    }
    ctx.closePath()
  } else if (type === 'star') {
    const pts = starPoints
    const step = Math.PI/pts
    for (let i=0; i<pts*2; i++) {
      const r = i%2===0 ? starR1 : starR2
      const a = i*step - Math.PI/2
      const px = width/2 + r*Math.cos(a)
      const py = height/2 + r*Math.sin(a)
      if (i===0) ctx.moveTo(px,py); else ctx.lineTo(px,py)
    }
    ctx.closePath()
  }

  if (fill && fill !== 'none') ctx.fill()
  if (stroke) ctx.stroke()
  ctx.restore()
}

export function saveProject(layers, canvasWidth, canvasHeight, bgColor, undoStack, redoStack) {
  const data = {
    version: 1,
    canvasWidth,
    canvasHeight,
    bgColor,
    undoStack: [],
    redoStack: [],
    layers: layers.map(layer => {
      const base = {
        id: layer.id,
        type: layer.type,
        name: layer.name,
        x: layer.x,
        y: layer.y,
        width: layer.width,
        height: layer.height,
        visible: layer.visible,
      }
      if (layer.type === 'background') {
        base.color = layer.color
      }
      if (layer.type === 'shape') {
        base.shape = layer.shape
      }
      if (layer.type === 'drawing' && layer.canvas) {
        base.imageDataUrl = layer.canvas.toDataURL()
      }
      return base
    })
  }

  const json = JSON.stringify(data, null, 2)
  const blob = new Blob([json], { type: 'text/plain' })
  const link = document.createElement('a')
  link.download = `${getTimestamp()}.sdp`
  link.href = URL.createObjectURL(blob)
  link.click()
}

export async function loadProject(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = async (e) => {
      try {
        const data = JSON.parse(e.target.result)
        // Load imageDataUrls back to Image objects for drawing layers
        for (const layer of data.layers) {
          if (layer.type === 'drawing' && layer.imageDataUrl) {
            // Will be restored by Canvas component
            layer._pendingImageUrl = layer.imageDataUrl
          }
        }
        resolve(data)
      } catch (err) {
        reject(err)
      }
    }
    reader.readAsText(file)
  })
}
