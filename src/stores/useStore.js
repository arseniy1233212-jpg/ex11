import { create } from 'zustand'

// Утилиты
const genId = () => Math.random().toString(36).slice(2, 9)

const createDrawingLayer = (x, y, w, h, name) => ({
  id: genId(),
  type: 'drawing',
  name: name || 'Drawing Layer',
  x, y, width: w, height: h,
  visible: true,
  canvas: null, // будет установлен при монтировании
  imageData: null,
})

const createShapeLayer = (x, y, w, h, name) => ({
  id: genId(),
  type: 'shape',
  name: name || 'Shape Layer',
  x, y, width: w, height: h,
  visible: true,
  shape: null, // { type, fill, stroke, strokeWidth, points... }
})

const createBackgroundLayer = (w, h, color) => ({
  id: 'background',
  type: 'background',
  name: 'Background',
  x: 0, y: 0, width: w, height: h,
  visible: true,
  color,
  canvas: null,
})

export const useStore = create((set, get) => ({
  // === CANVAS ===
  canvasWidth: 800,
  canvasHeight: 600,
  bgColor: '#ffffff',
  initialized: false,

  // === LAYERS ===
  layers: [], // [top, ..., bottom], background always last
  activeLayerId: null,

  // === TOOLS ===
  activeTool: 'brush', // brush | shape | stamp | fill | move
  brushSize: 6, // small=2 med=6 large=14
  brushColor: '#6c63ff',
  fillColor: '#ff6584',

  // === SHAPES ===
  shapeType: 'rectangle', // rectangle | oval | polygon | star
  polygonSides: 5,
  starPoints: 5,
  starR1: 80,
  starR2: 40,
  shapeFilled: true,

  // === STAMP ===
  stampTemplate: 0, // 0-3 default, 4 = custom
  customStampImg: null,

  // === COLOR HISTORY ===
  recentColors: ['#6c63ff', '#ff6584', '#43e97b', '#f97316', '#06b6d4', '#ffffff', '#000000', '#ff0000'],

  // === UNDO/REDO ===
  undoStack: [], // max 3
  redoStack: [],

  // === INIT ===
  initCanvas: (width, height, bgColor) => {
    const bg = createBackgroundLayer(width, height, bgColor)
    const firstLayer = createDrawingLayer(0, 0, width, height, 'Layer 1')
    set({
      canvasWidth: width,
      canvasHeight: height,
      bgColor,
      layers: [firstLayer, bg],
      activeLayerId: firstLayer.id,
      initialized: true,
      undoStack: [],
      redoStack: [],
    })
  },

  setCanvasSize: (w, h) => set(s => {
    const layers = s.layers.map(l =>
      l.id === 'background' ? { ...l, width: w, height: h } : l
    )
    return { canvasWidth: w, canvasHeight: h, layers }
  }),

  // === ACTIVE LAYER ===
  setActiveLayer: (id) => set({ activeLayerId: id }),

  getActiveLayer: () => {
    const s = get()
    return s.layers.find(l => l.id === s.activeLayerId) || null
  },

  // === LAYER OPS ===
  addDrawingLayer: () => {
    const s = get()
    const name = `Layer ${s.layers.filter(l => l.type === 'drawing').length + 1}`
    const layer = createDrawingLayer(0, 0, s.canvasWidth, s.canvasHeight, name)
    const bgIdx = s.layers.findIndex(l => l.id === 'background')
    const layers = [...s.layers]
    layers.splice(bgIdx, 0, layer)
    set({ layers, activeLayerId: layer.id })
    return layer
  },

  addShapeLayer: (shapeData, x, y, w, h) => {
    const s = get()
    const activeIdx = s.layers.findIndex(l => l.id === s.activeLayerId)
    const layer = createShapeLayer(x, y, w, h, `Shape ${s.layers.filter(l => l.type === 'shape').length + 1}`)
    layer.shape = shapeData
    const layers = [...s.layers]
    const insertIdx = activeIdx >= 0 ? activeIdx : 0
    layers.splice(insertIdx, 0, layer)
    set({ layers, activeLayerId: layer.id })
    return layer
  },

  deleteLayer: (id) => {
    if (id === 'background') return
    const s = get()
    const layers = s.layers.filter(l => l.id !== id)
    const newActive = s.activeLayerId === id
      ? (layers.find(l => l.type !== 'background')?.id || null)
      : s.activeLayerId
    set({ layers, activeLayerId: newActive })
  },

  moveLayerUp: (id) => {
    if (id === 'background') return
    const s = get()
    const layers = [...s.layers]
    const idx = layers.findIndex(l => l.id === id)
    if (idx <= 0) return
    ;[layers[idx - 1], layers[idx]] = [layers[idx], layers[idx - 1]]
    set({ layers })
  },

  moveLayerDown: (id) => {
    if (id === 'background') return
    const s = get()
    const layers = [...s.layers]
    const idx = layers.findIndex(l => l.id === id)
    const bgIdx = layers.findIndex(l => l.id === 'background')
    if (idx < 0 || idx >= bgIdx - 1) return
    ;[layers[idx + 1], layers[idx]] = [layers[idx], layers[idx + 1]]
    set({ layers })
  },

  toggleLayerVisible: (id) => set(s => ({
    layers: s.layers.map(l => l.id === id ? { ...l, visible: !l.visible } : l)
  })),

  updateLayerGeometry: (id, x, y, w, h) => set(s => ({
    layers: s.layers.map(l => l.id === id ? { ...l, x, y, width: w, height: h } : l)
  })),

  registerLayerCanvas: (id, canvas) => set(s => ({
    layers: s.layers.map(l => l.id === id ? { ...l, canvas } : l)
  })),

  // === TOOL SETTINGS ===
  setActiveTool: (t) => set({ activeTool: t }),
  setBrushSize: (s) => set({ brushSize: s }),
  setBrushColor: (c) => {
    set(s => {
      const recent = [c, ...s.recentColors.filter(x => x !== c)].slice(0, 8)
      return { brushColor: c, recentColors: recent }
    })
  },
  setFillColor: (c) => set({ fillColor: c }),
  setShapeType: (t) => set({ shapeType: t }),
  setPolygonSides: (n) => set({ polygonSides: n }),
  setStarPoints: (n) => set({ starPoints: n }),
  setStarR1: (r) => set({ starR1: r }),
  setStarR2: (r) => set({ starR2: r }),
  setShapeFilled: (v) => set({ shapeFilled: v }),
  setStampTemplate: (i) => set({ stampTemplate: i }),
  setCustomStampImg: (img) => set({ customStampImg: img, stampTemplate: 4 }),

  // === UNDO/REDO ===
  pushUndo: (snapshot) => set(s => {
    const stack = [...s.undoStack, snapshot].slice(-3)
    return { undoStack: stack, redoStack: [] }
  }),

  undo: () => {
    const s = get()
    if (s.undoStack.length === 0) return
    const snapshot = s.undoStack[s.undoStack.length - 1]
    const undoStack = s.undoStack.slice(0, -1)
    // current state -> redo
    const currentSnapshot = s._captureSnapshot?.()
    const redoStack = currentSnapshot ? [...s.redoStack, currentSnapshot] : s.redoStack
    set({ undoStack, redoStack })
    s._applySnapshot?.(snapshot)
  },

  redo: () => {
    const s = get()
    if (s.redoStack.length === 0) return
    const snapshot = s.redoStack[s.redoStack.length - 1]
    const redoStack = s.redoStack.slice(0, -1)
    const currentSnapshot = s._captureSnapshot?.()
    const undoStack = currentSnapshot ? [...s.undoStack, currentSnapshot].slice(-3) : s.undoStack
    set({ undoStack, redoStack })
    s._applySnapshot?.(snapshot)
  },

  registerSnapshotHandlers: (capture, apply) => {
    set({ _captureSnapshot: capture, _applySnapshot: apply })
  },
}))
