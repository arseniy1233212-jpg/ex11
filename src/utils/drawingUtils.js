// Shape drawing helpers for canvas and SVG

export function drawShape(ctx, shapeType, x, y, w, h, options = {}) {
  const { fill, stroke, strokeWidth = 2, polygonSides = 5, starPoints = 5, starR1 = 80, starR2 = 40 } = options
  ctx.save()
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = strokeWidth }
  if (fill) ctx.fillStyle = fill

  ctx.beginPath()

  switch (shapeType) {
    case 'rectangle':
      ctx.rect(x, y, w, h)
      break
    case 'oval':
      ctx.ellipse(x + w/2, y + h/2, Math.abs(w/2), Math.abs(h/2), 0, 0, Math.PI*2)
      break
    case 'polygon':
      drawPolygon(ctx, x + w/2, y + h/2, Math.min(Math.abs(w), Math.abs(h))/2, polygonSides)
      break
    case 'star':
      drawStar(ctx, x + w/2, y + h/2, starR1, starR2, starPoints)
      break
  }

  if (fill && fill !== 'transparent') ctx.fill()
  if (stroke) ctx.stroke()
  ctx.restore()
}

export function drawPolygon(ctx, cx, cy, r, sides) {
  const angleStep = (Math.PI * 2) / sides
  const startAngle = -Math.PI / 2
  ctx.moveTo(cx + r * Math.cos(startAngle), cy + r * Math.sin(startAngle))
  for (let i = 1; i <= sides; i++) {
    const a = startAngle + i * angleStep
    ctx.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a))
  }
  ctx.closePath()
}

export function drawStar(ctx, cx, cy, r1, r2, points) {
  const angleStep = Math.PI / points
  ctx.moveTo(cx, cy - r1)
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? r1 : r2
    const angle = i * angleStep - Math.PI/2
    ctx.lineTo(cx + r * Math.cos(angle), cy + r * Math.sin(angle))
  }
  ctx.closePath()
}

export function getShapeForSVG(shapeType, w, h, options = {}) {
  const { polygonSides = 5, starPoints = 5, starR1, starR2 } = options
  const cx = w/2, cy = h/2

  if (shapeType === 'rectangle') {
    return `<rect x="0" y="0" width="${w}" height="${h}"/>`
  }
  if (shapeType === 'oval') {
    return `<ellipse cx="${cx}" cy="${cy}" rx="${cx}" ry="${cy}"/>`
  }
  if (shapeType === 'polygon') {
    const r = Math.min(w,h)/2
    const pts = polygonPoints(cx, cy, r, polygonSides)
    return `<polygon points="${pts}"/>`
  }
  if (shapeType === 'star') {
    const pts = starSVGPoints(cx, cy, starR1||cx*0.9, starR2||cx*0.45, starPoints)
    return `<polygon points="${pts}"/>`
  }
  return ''
}

function polygonPoints(cx, cy, r, sides) {
  const step = (Math.PI*2)/sides
  const start = -Math.PI/2
  return Array.from({length:sides}, (_,i) => {
    const a = start + i*step
    return `${cx + r*Math.cos(a)},${cy + r*Math.sin(a)}`
  }).join(' ')
}

function starSVGPoints(cx, cy, r1, r2, pts) {
  const step = Math.PI/pts
  return Array.from({length:pts*2}, (_,i) => {
    const r = i%2===0 ? r1 : r2
    const a = i*step - Math.PI/2
    return `${cx + r*Math.cos(a)},${cy + r*Math.sin(a)}`
  }).join(' ')
}

// Flood fill algorithm (4-connected)
export function floodFill(imageData, startX, startY, fillColor) {
  const { data, width, height } = imageData
  const idx = (y, x) => (y * width + x) * 4

  const startIdx = idx(startY, startX)
  const startR = data[startIdx], startG = data[startIdx+1], startB = data[startIdx+2], startA = data[startIdx+3]

  const [fr, fg, fb, fa] = hexToRgba(fillColor)

  // If same color, skip
  if (startR === fr && startG === fg && startB === fb && startA === fa) return imageData

  const tolerance = 10
  function matches(i) {
    return Math.abs(data[i] - startR) <= tolerance &&
           Math.abs(data[i+1] - startG) <= tolerance &&
           Math.abs(data[i+2] - startB) <= tolerance &&
           Math.abs(data[i+3] - startA) <= tolerance
  }

  function paint(i) {
    data[i] = fr; data[i+1] = fg; data[i+2] = fb; data[i+3] = fa
  }

  const stack = [[startX, startY]]
  const visited = new Uint8Array(width * height)
  visited[startY * width + startX] = 1

  while (stack.length) {
    const [x, y] = stack.pop()
    const i = idx(y, x)
    if (!matches(i)) continue
    paint(i)

    const neighbors = [[x-1,y],[x+1,y],[x,y-1],[x,y+1]]
    for (const [nx, ny] of neighbors) {
      if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
        const ni = ny * width + nx
        if (!visited[ni]) {
          visited[ni] = 1
          stack.push([nx, ny])
        }
      }
    }
  }

  return imageData
}

export function hexToRgba(hex) {
  hex = hex.replace('#', '')
  if (hex.length === 3) hex = hex.split('').map(c=>c+c).join('')
  const r = parseInt(hex.slice(0,2),16)
  const g = parseInt(hex.slice(2,4),16)
  const b = parseInt(hex.slice(4,6),16)
  return [r, g, b, 255]
}

export function getTimestamp() {
  const now = new Date()
  const pad = n => String(n).padStart(2, '0')
  const y = now.getFullYear()
  const m = pad(now.getMonth()+1)
  const d = pad(now.getDate())
  const h = pad(now.getHours())
  const i = pad(now.getMinutes())
  const s = pad(now.getSeconds())
  return `${y}${m}${d}_${h}${i}${s}`
}

// STAMP default templates drawn on canvas
export const STAMP_DRAWERS = [
  // Star
  (ctx, x, y, size) => {
    ctx.save()
    ctx.translate(x, y)
    ctx.beginPath()
    drawStar(ctx, 0, 0, size, size*0.4, 5)
    ctx.fillStyle = '#facc15'
    ctx.fill()
    ctx.restore()
  },
  // Heart
  (ctx, x, y, size) => {
    ctx.save()
    ctx.translate(x, y)
    ctx.fillStyle = '#ef4444'
    ctx.beginPath()
    const s = size * 0.6
    ctx.moveTo(0, s*0.3)
    ctx.bezierCurveTo(-s, -s*0.5, -s*2, s*0.3, 0, s*1.1)
    ctx.bezierCurveTo(s*2, s*0.3, s, -s*0.5, 0, s*0.3)
    ctx.fill()
    ctx.restore()
  },
  // Flame
  (ctx, x, y, size) => {
    ctx.save()
    ctx.translate(x, y)
    ctx.fillStyle = '#f97316'
    ctx.beginPath()
    const s = size
    ctx.moveTo(0, s)
    ctx.bezierCurveTo(-s*0.5, s*0.5, -s*0.7, -s*0.2, 0, -s)
    ctx.bezierCurveTo(s*0.7, -s*0.2, s*0.5, s*0.5, 0, s)
    ctx.fill()
    ctx.restore()
  },
  // Diamond
  (ctx, x, y, size) => {
    ctx.save()
    ctx.translate(x, y)
    ctx.fillStyle = '#06b6d4'
    ctx.beginPath()
    ctx.moveTo(0, -size)
    ctx.lineTo(size*0.7, 0)
    ctx.lineTo(0, size)
    ctx.lineTo(-size*0.7, 0)
    ctx.closePath()
    ctx.fill()
    ctx.restore()
  },
]
