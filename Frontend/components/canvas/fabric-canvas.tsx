"use client"

import { useEffect, useRef, useImperativeHandle, forwardRef, useState } from "react"
import { motion } from "framer-motion"

interface FabricCanvasProps {
  canvasId: string
  drawingMode?: string
  drawingColor?: string
  lineWidth?: number
  initialData?: any
  onObjectSelect?: (obj: any) => void
  onObjectCountChange?: (count: number) => void
  onModeChange?: (mode: string) => void
}

export const FabricCanvas = forwardRef((props: FabricCanvasProps, ref) => {
  const {
    canvasId,
    drawingMode = "select",
    drawingColor = "#000000",
    lineWidth = 2,
    initialData = null,
    onObjectSelect,
    onObjectCountChange,
    onModeChange,
  } = props

  const canvasElRef = useRef<HTMLCanvasElement>(null)
  const fabricCanvasRef = useRef<any>(null)
  const [fabricLoaded, setFabricLoaded] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Live refs for current tool settings used inside event handlers
  const drawingModeRef = useRef(drawingMode)
  const drawingColorRef = useRef(drawingColor)
  const lineWidthRef = useRef(lineWidth)
  // History stacks
  const undoStackRef = useRef<any[]>([])
  const redoStackRef = useRef<any[]>([])
  const isRestoringRef = useRef(false)
  const maxHistory = 50

  // Drag-to-draw shape state
  const isDrawingShapeRef = useRef(false)
  const shapeStartRef = useRef<{x:number;y:number}|null>(null)
  const currentShapeRef = useRef<any>(null)
  const currentLineRef = useRef<any>(null)

  // Global history helper (uses ref so callable from any effect)
  const pushHistory = (reason: string) => {
    const canvas = fabricCanvasRef.current
    if (!canvas || isRestoringRef.current) return
    try {
      const snapshot = canvas.toJSON(["erasable"])
      undoStackRef.current.push(snapshot)
      if (undoStackRef.current.length > maxHistory) {
        undoStackRef.current.shift()
      }
      redoStackRef.current = []
      console.log("History push:", reason, "undo size:", undoStackRef.current.length)
    } catch (e) {
      console.warn("Failed to push history:", e)
    }
  }

  useEffect(() => {
    drawingModeRef.current = drawingMode
    drawingColorRef.current = drawingColor
    lineWidthRef.current = lineWidth
  }, [drawingMode, drawingColor, lineWidth])

  // Load Fabric.js dynamically
  useEffect(() => {
    const loadFabric = async () => {
      try {
        console.log("Attempting to load Fabric.js...")
        // Fabric v6 exports everything as named exports
        const fabricModule = await import("fabric")
        console.log("Fabric module imported, available exports:", Object.keys(fabricModule).slice(0, 20))
        console.log("Canvas class:", fabricModule.Canvas)
        console.log("Rect class:", fabricModule.Rect)
        console.log("Circle class:", fabricModule.Circle)
        ;(window as any).fabric = fabricModule
        setFabricLoaded(true)
        console.log("Fabric.js loaded and ready")
      } catch (err) {
        console.error("Failed to load Fabric.js:", err)
        setError("Failed to load canvas library")
        setFabricLoaded(false)
      }
    }
    loadFabric()
  }, [])

  // Initialize Fabric canvas
  useEffect(() => {
    if (!canvasElRef.current || !fabricLoaded) return

    const fabric = (window as any).fabric
    if (!fabric || !fabric.Canvas) {
      console.error("Fabric Canvas not available", fabric)
      setError("Canvas library not properly loaded")
      return
    }

    console.log("Initializing Fabric canvas...")

    let fabricCanvas: any
    try {
      // Set canvas element dimensions first
      canvasElRef.current.width = 1200
      canvasElRef.current.height = 675
      
      // Create Fabric canvas - v6 uses Canvas class directly
      fabricCanvas = new fabric.Canvas(canvasElRef.current, {
        width: 1200,
        height: 675,
        backgroundColor: "#ffffff",
        selection: true,
        renderOnAddRemove: true,
        enableRetinaScaling: false,
        allowTouchScrolling: false,
        preserveObjectStacking: true,
      })

      fabricCanvasRef.current = fabricCanvas
      
      // Log canvas elements to verify dual-canvas setup
      console.log("Canvas initialized with dimensions:", fabricCanvas.width, "x", fabricCanvas.height)
      console.log("Lower canvas element:", fabricCanvas.lowerCanvasEl)
      console.log("Upper canvas element:", fabricCanvas.upperCanvasEl)
      console.log("Lower canvas ready:", !!fabricCanvas.lowerCanvasEl)
      console.log("Upper canvas ready:", !!fabricCanvas.upperCanvasEl)

      // Ensure upper canvas is transparent, but keep lower canvas white to prevent transparency showing page background
      try {
        if (fabricCanvas.upperCanvasEl) {
          fabricCanvas.upperCanvasEl.style.background = 'transparent'
        }
        if (fabricCanvas.lowerCanvasEl) {
          // Keep a solid white background on the drawing surface
          fabricCanvas.lowerCanvasEl.style.background = '#ffffff'
        }
      } catch {}

      // Subtle selection styling (hide blue box, keep handles visible)
      fabricCanvas.selectionColor = 'rgba(0,0,0,0)'
      fabricCanvas.selectionBorderColor = 'rgba(0,0,0,0)'
      fabricCanvas.selectionLineWidth = 1
      
      // Initialize the free drawing brush for pen tool
      if (fabric.PencilBrush) {
        const brush = new fabric.PencilBrush(fabricCanvas)
        brush.color = "#000000"
        brush.width = 2
        fabricCanvas.freeDrawingBrush = brush
        console.log("Default PencilBrush initialized")
      } else {
        console.warn("PencilBrush not available in this Fabric version")
      }
      
      // Force an initial render
      fabricCanvas.renderAll()
      
      console.log("Fabric Canvas instance created and rendered")
      console.log("Canvas dimensions:", fabricCanvas.getWidth(), "x", fabricCanvas.getHeight())
      console.log("Canvas element:", canvasElRef.current)
      console.log("Canvas backgroundColor:", fabricCanvas.backgroundColor)
    } catch (err) {
      console.error("Failed to create Fabric Canvas:", err)
      setError("Failed to initialize canvas")
      return
    }

    // Push initial baseline
    pushHistory("init")

    // Keyboard shortcuts: Ctrl+Z / Ctrl+Y and Delete
    const keyHandler = (ev: KeyboardEvent) => {
      const target = ev.target as HTMLElement
      const isTyping = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || (target as any).isContentEditable)
      if (isTyping) return
      // Undo: Ctrl+Z (or Cmd+Z)
      if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'z') {
        ev.preventDefault()
        ;(ref as any)?.current?.undo?.()
        return
      }
      // Redo: Ctrl+Y or Ctrl+Shift+Z
      if ((ev.ctrlKey || ev.metaKey) && (ev.key.toLowerCase() === 'y' || (ev.shiftKey && ev.key.toLowerCase() === 'z'))) {
        ev.preventDefault()
        ;(ref as any)?.current?.redo?.()
        return
      }
      // Delete key
      if (ev.key === 'Delete') {
        ev.preventDefault()
        ;(ref as any)?.current?.deleteSelected?.()
      }
    }
    window.addEventListener('keydown', keyHandler)

    // Event listeners
    fabricCanvas.on("selection:created", (e: any) => {
      onObjectSelect?.(e.selected[0])
    })

    fabricCanvas.on("selection:updated", (e: any) => {
      onObjectSelect?.(e.selected[0])
    })

    fabricCanvas.on("selection:cleared", () => {
      onObjectSelect?.(null)
    })

    const updateObjectCount = () => {
      const count = fabricCanvas.getObjects().length
      onObjectCountChange?.(count)
    }



      fabricCanvas.on("object:added", updateObjectCount)
      fabricCanvas.on("object:removed", updateObjectCount)
      fabricCanvas.on("object:modified", () => {
        updateObjectCount()
        pushHistory("object:modified")
      })

      // Capture text edits as a single history entry when editing finishes
      fabricCanvas.on("editing:exited", (e: any) => {
        const target = e?.target
        if (target && (target.type === 'textbox' || target.type === 'i-text' || target.type === 'text')) {
          pushHistory("text:edited")
        }
      })

      // Also trigger render on object events to ensure visibility
      fabricCanvas.on("object:added", () => {
        console.log("Object added, rendering canvas")
        fabricCanvas.renderAll()
        // Do NOT push history here to avoid duplicate snapshots with path:created/shape handlers
      })

      // Handle path creation for pen/eraser drawing (v6 safe + fallbacks)
      fabricCanvas.on("path:created", (e: any) => {
        try {
          console.log("Path created event fired!")
          const path = e?.path
          if (!path) {
            console.warn("No path provided in event")
            return
          }

          // Ensure essential props
          const mode = drawingModeRef.current
          const color = drawingColorRef.current
          const width = lineWidthRef.current

          if (!path.stroke) path.stroke = color || "#000000"
          if (!path.strokeWidth) path.strokeWidth = width || 2
          path.strokeLineCap = 'round'
          path.strokeLineJoin = 'round'
          // Default interaction
          path.selectable = true
          path.evented = true
          path.perPixelTargetFind = true
          // Hide intrusive selection border but keep corners
          ;(path as any).borderColor = 'rgba(0,0,0,0)'
          ;(path as any).cornerColor = '#7c3aed'
          ;(path as any).cornerStyle = 'circle'
          ;(path as any).cornerSize = 9

          // Normalize dimensions if needed
          if ((path.width === 0 && path.height === 0) || path.pathOffset == null) {
            path.set({ dirty: true, objectCaching: false })
            path.setCoords()
          }

          const objects = fabricCanvas.getObjects()
          const alreadyInCanvas = objects.includes(path)
          console.log("Objects count before commit:", objects.length, "alreadyInCanvas:", alreadyInCanvas)

          // Fallback: explicitly add the path if Fabric didn't
          if (!alreadyInCanvas) {
            console.log("Adding path to canvas explicitly (fallback)")
            fabricCanvas.add(path)
          }

          // If eraser mode and EraserBrush is unavailable, fallback = solid white paint (no transparency)
          if (mode === 'eraser') {
            const hasEraserBrush = !!(fabric as any).EraserBrush
            if (!hasEraserBrush) {
              path.stroke = '#ffffff'
              ;(path as any).opacity = 1
              // Ensure no transparent compositing — just paint white over content
              delete (path as any).globalCompositeOperation
              path.selectable = false
              path.evented = false
              try {
                fabricCanvas.backgroundColor = '#ffffff'
                if (fabricCanvas.lowerCanvasEl) fabricCanvas.lowerCanvasEl.style.background = '#ffffff'
              } catch {}
            }
          }

          // Styling: hide borders, keep controls for when user switches to Select tool
          path.hasBorders = false
          path.hasControls = true
          path.hoverCursor = 'move'

          // IMPORTANT: Do NOT auto-select after drawing; this avoids the box appearing.
          // User can switch to the Select tool to move/resize as desired.
          fabricCanvas.discardActiveObject()
          fabricCanvas.requestRenderAll()

          // Commit a single history snapshot for this path
          const afterObjects = fabricCanvas.getObjects()
          console.log("Objects count after commit:", afterObjects.length)
          pushHistory("path:created")
        } catch (err) {
          console.error("Error in path:created handler:", err)
        }
      })

      // Safety net: ensure a repaint after finishing a stroke
      fabricCanvas.on("mouse:up", () => {
        if (fabricCanvas.isDrawingMode) {
          requestAnimationFrame(() => fabricCanvas.requestRenderAll())
        }
      })

      console.log("Fabric canvas initialized successfully")
      
    return () => {
      window.removeEventListener('keydown', keyHandler)
      fabricCanvas.dispose()
    }
  }, [fabricLoaded, onObjectSelect, onObjectCountChange])

  // Load initial data
  useEffect(() => {
    if (!fabricCanvasRef.current || !initialData || !fabricLoaded) return

    console.log("Loading initial Fabric data...")
    isRestoringRef.current = true
    fabricCanvasRef.current.loadFromJSON(initialData, () => {
      // Sanitize any legacy eraser paths that used destination-out
      try {
        let patched = 0
        fabricCanvasRef.current.getObjects().forEach((obj: any) => {
          if ((obj as any).globalCompositeOperation === 'destination-out') {
            delete (obj as any).globalCompositeOperation
            obj.stroke = '#ffffff'
            obj.opacity = 1
            obj.selectable = false
            patched++
          }
        })
        if (patched) console.log(`Sanitized ${patched} legacy eraser paths from loaded data`)
      } catch {}

      // Ensure background is solid white
      fabricCanvasRef.current.backgroundColor = '#ffffff'
      fabricCanvasRef.current.renderAll()
      const count = fabricCanvasRef.current.getObjects().length
      onObjectCountChange?.(count)
      console.log("Fabric data loaded successfully")
      // Reset history baseline to loaded data
      undoStackRef.current = [fabricCanvasRef.current.toJSON(["erasable"])]
      redoStackRef.current = []
      isRestoringRef.current = false
    })
  }, [initialData, fabricLoaded, onObjectCountChange])

  // Handle drawing mode changes
  useEffect(() => {
    const fabricCanvas = fabricCanvasRef.current
    if (!fabricCanvas || !fabricLoaded) return

    const fabric = (window as any).fabric
    if (!fabric) return

    // Reset all modes
    fabricCanvas.isDrawingMode = false
    fabricCanvas.selection = true
    fabricCanvas.forEachObject((obj: any) => {
      obj.selectable = true
      obj.perPixelTargetFind = true
      if ((fabric as any).EraserBrush) obj.erasable = true
    })

    // Always pin a solid white background regardless of mode to avoid reveal of page background
    try {
      fabricCanvas.backgroundColor = '#ffffff'
      if (fabricCanvas.lowerCanvasEl) {
        fabricCanvas.lowerCanvasEl.style.background = '#ffffff'
      }
    } catch {}

    switch (drawingMode) {
      case "pen": {
        console.log("Enabling pen drawing mode, color:", drawingColor, "width:", lineWidth)
        fabricCanvas.isDrawingMode = true
        fabricCanvas.selection = false
        if (fabric && fabric.PencilBrush) {
          const brush = new fabric.PencilBrush(fabricCanvas)
          brush.color = drawingColor
          brush.width = lineWidth
          brush.strokeLineCap = 'round'
          brush.strokeLineJoin = 'round'
          fabricCanvas.freeDrawingBrush = brush
        } else {
          console.error("PencilBrush not available!")
        }
        break
      }
      case "eraser": {
        fabricCanvas.isDrawingMode = true
        if ((fabric as any).EraserBrush) {
          const eraser = new (fabric as any).EraserBrush(fabricCanvas)
          eraser.width = Math.max(8, lineWidth * 2)
          fabricCanvas.freeDrawingBrush = eraser
          fabricCanvas.forEachObject((o: any) => (o.erasable = true))
        } else {
          const eraser = new fabric.PencilBrush(fabricCanvas)
          eraser.color = '#ffffff'
          eraser.width = Math.max(8, lineWidth * 2)
          eraser.strokeLineCap = 'round'
          eraser.strokeLineJoin = 'round'
          ;(eraser as any).opacity = 1
          fabricCanvas.freeDrawingBrush = eraser
        }
        // Keep background white in eraser mode
        try {
          fabricCanvas.backgroundColor = '#ffffff'
          if (fabricCanvas.lowerCanvasEl) fabricCanvas.lowerCanvasEl.style.background = '#ffffff'
        } catch {}
        break
      }
      case "select": {
        fabricCanvas.selection = true
        fabricCanvas.isDrawingMode = false
        fabricCanvas.forEachObject((obj: any) => {
          obj.selectable = true
          obj.hasBorders = false
          obj.hasControls = true
        })
        fabricCanvas.requestRenderAll()
        break
      }
      case "rectangle":
      case "circle": {
        fabricCanvas.selection = false
        // Keep existing objects selectable false during drawing to avoid handle drags creating shapes
        fabricCanvas.forEachObject((obj: any) => { obj.selectable = false })
        break
      }
      case "text": {
        // Text placement is a click; keep selection off during placement
        fabricCanvas.selection = false
        break
      }
    }
  }, [drawingMode, drawingColor, lineWidth, fabricLoaded])

  // Handle shape/text creation by drag (rectangle/circle) and click (text)
  useEffect(() => {
    const fabricCanvas = fabricCanvasRef.current
    if (!fabricCanvas || !fabricLoaded) return
    const fabric = (window as any).fabric
    if (!fabric) return

    const onMouseDown = (e: any) => {
      // If mouse down happened on an existing object (e.target), don't start a new shape.
      if (e?.target) {
        return
      }
      const mode = drawingModeRef.current
      const color = drawingColorRef.current
      const width = lineWidthRef.current
      // Handle Line tool and Pen+Shift straight segment
      if (mode === 'line' || (mode === 'pen' && e?.e?.shiftKey)) {
        const p = fabricCanvas.getPointer(e.e)
        const line = new fabric.Line([p.x, p.y, p.x, p.y], {
          stroke: color,
          strokeWidth: width,
          strokeLineCap: 'round',
          strokeLineJoin: 'round',
          selectable: false,
          evented: false,
        })
        currentLineRef.current = line
        isDrawingShapeRef.current = true
        shapeStartRef.current = { x: p.x, y: p.y }
        // Temporarily turn off free drawing if we are in pen+shift
        if (mode === 'pen') {
          fabricCanvas.isDrawingMode = false
        }
        fabricCanvas.add(line)
        return
      }
      if (mode === 'rectangle' && fabric.Rect) {
        const p = fabricCanvas.getPointer(e.e)
        isDrawingShapeRef.current = true
        shapeStartRef.current = { x: p.x, y: p.y }
        const rect = new fabric.Rect({
          left: p.x,
          top: p.y,
          width: 1,
          height: 1,
          fill: 'transparent',
          stroke: color,
          strokeWidth: width,
          selectable: false,
          hasControls: true,
          hasBorders: false,
        })
        currentShapeRef.current = rect
        fabricCanvas.add(rect)
      } else if (mode === 'circle' && (fabric.Ellipse || fabric.Circle)) {
        const p = fabricCanvas.getPointer(e.e)
        isDrawingShapeRef.current = true
        shapeStartRef.current = { x: p.x, y: p.y }
        const ellipse = new (fabric.Ellipse || fabric.Circle)({
          left: p.x,
          top: p.y,
          originX: 'left',
          originY: 'top',
          rx: 1,
          ry: 1,
          fill: 'transparent',
          stroke: drawingColorRef.current,
          strokeWidth: lineWidthRef.current,
          selectable: false,
          hasControls: true,
          hasBorders: false,
        }) as any
        currentShapeRef.current = ellipse
        fabricCanvas.add(ellipse)
      } else if (mode === 'text' && (fabric.Textbox || fabric.IText)) {
        const p = fabricCanvas.getPointer(e.e)
        const TextCtor = fabric.Textbox || fabric.IText
        const text = new TextCtor('Text here', {
          left: p.x,
          top: p.y,
          fill: drawingColorRef.current,
          fontSize: 24,
          editable: true,
          hasControls: true,
          hasBorders: false,
        })
        fabricCanvas.add(text)
        fabricCanvas.setActiveObject(text)
        if (text.enterEditing) text.enterEditing()
        if (text.selectAll) text.selectAll()
        fabricCanvas.requestRenderAll()
        pushHistory('text:added')
      }
    }

    const onMouseMove = (e: any) => {
      if (!isDrawingShapeRef.current) return
      // Update line drawing first
      if (currentLineRef.current) {
        const start = shapeStartRef.current!
        const p = fabricCanvas.getPointer(e.e)
        let dx = p.x - start.x
        let dy = p.y - start.y
        if (e?.e?.shiftKey) {
          const angle = Math.atan2(dy, dx)
          const step = Math.PI / 4 // 45 deg
          const snapped = Math.round(angle / step) * step
          const len = Math.hypot(dx, dy)
          dx = Math.cos(snapped) * len
          dy = Math.sin(snapped) * len
        }
        const x2 = start.x + dx
        const y2 = start.y + dy
        currentLineRef.current.set({ x1: start.x, y1: start.y, x2, y2 })
        currentLineRef.current.setCoords()
        fabricCanvas.requestRenderAll()
        return
      }
      if (!currentShapeRef.current) return
      const start = shapeStartRef.current!
      const p = fabricCanvas.getPointer(e.e)
      const x = Math.min(p.x, start.x)
      const y = Math.min(p.y, start.y)
      const w = Math.abs(p.x - start.x)
      const h = Math.abs(p.y - start.y)
      const constrain = e?.e?.shiftKey === true
      const shape = currentShapeRef.current
      if (shape.type === 'rect') {
        const size = constrain ? Math.max(w, h) : undefined
        shape.set({ left: x, top: y, width: (constrain ? size : w) || 1, height: (constrain ? size : h) || 1 })
      } else if (shape.type === 'ellipse' || shape.type === 'circle') {
        // Use ellipse radii; constrain to circle if shift pressed
        const rx = Math.max(1, (constrain ? Math.max(w, h) : w) / 2)
        const ry = Math.max(1, (constrain ? Math.max(w, h) : h) / 2)
        shape.set({ left: x, top: y, rx, ry })
      }
      shape.setCoords()
      fabricCanvas.requestRenderAll()
    }

    const onMouseUp = () => {
      if (!isDrawingShapeRef.current) return
      const line = currentLineRef.current
      const shape = currentShapeRef.current
      isDrawingShapeRef.current = false
      shapeStartRef.current = null
      if (line) {
        currentLineRef.current = null
        // If the line has zero length, remove it
        const pts = line as any
        if (pts.x1 === pts.x2 && pts.y1 === pts.y2) {
          fabricCanvas.remove(line)
        } else {
          // Keep it unselected to allow immediate next draw
          line.selectable = false
          line.evented = false
          pushHistory('line:created')
        }
        // If pen+shift, restore pen drawing mode; keep Line tool active like Paint
        if (drawingModeRef.current === 'pen') {
          fabricCanvas.isDrawingMode = true
        }
        fabricCanvas.requestRenderAll()
        return
      }
      currentShapeRef.current = null
      if (shape) {
        // Keep it unselected so you can keep drawing new ones
        shape.selectable = false
        fabricCanvas.requestRenderAll()
        pushHistory('shape:created')
      }
    }

    fabricCanvas.on('mouse:down', onMouseDown)
    fabricCanvas.on('mouse:move', onMouseMove)
    fabricCanvas.on('mouse:up', onMouseUp)

    return () => {
      fabricCanvas.off('mouse:down', onMouseDown)
      fabricCanvas.off('mouse:move', onMouseMove)
      fabricCanvas.off('mouse:up', onMouseUp)
    }
  }, [fabricLoaded])

  // Expose methods via ref
  useImperativeHandle(ref, () => ({
    toJSON: () => {
      return fabricCanvasRef.current?.toJSON()
    },
    toDataURL: () => {
      return fabricCanvasRef.current?.toDataURL("png")
    },
    clear: () => {
      fabricCanvasRef.current?.clear()
      fabricCanvasRef.current?.setBackgroundColor("#ffffff", () => {
        fabricCanvasRef.current?.renderAll()
      })
      // Reset history after clear
      undoStackRef.current = [fabricCanvasRef.current?.toJSON(["erasable"]) || {}]
      redoStackRef.current = []
    },
    deleteSelected: () => {
      const activeObjects = fabricCanvasRef.current?.getActiveObjects()
      if (activeObjects && activeObjects.length > 0) {
        activeObjects.forEach((obj: any) => {
          fabricCanvasRef.current?.remove(obj)
        })
        fabricCanvasRef.current?.discardActiveObject()
        fabricCanvasRef.current?.renderAll()
        // Push history on deletion
        try {
          const snapshot = fabricCanvasRef.current?.toJSON(["erasable"]) || {}
          undoStackRef.current.push(snapshot)
          redoStackRef.current = []
        } catch {}
      }
    },
    undo: async () => {
      const canvas = fabricCanvasRef.current
      if (!canvas) return
      // Need at least 2 snapshots to undo: [baseline, current]
      if (undoStackRef.current.length < 2) return
      const current = undoStackRef.current.pop() // remove current snapshot
      const prev = undoStackRef.current[undoStackRef.current.length - 1]
      redoStackRef.current.push(current)
      isRestoringRef.current = true
      await new Promise<void>((resolve) => canvas.loadFromJSON(prev, () => resolve()))
      isRestoringRef.current = false
      canvas.renderAll()
    },
    redo: async () => {
      const canvas = fabricCanvasRef.current
      if (!canvas) return
      if (redoStackRef.current.length === 0) return
      const next = redoStackRef.current.pop()
      if (!next) return
      const current = canvas.toJSON(["erasable"]) // push current to undo
      undoStackRef.current.push(current)
      isRestoringRef.current = true
      await new Promise<void>((resolve) => canvas.loadFromJSON(next, () => resolve()))
      isRestoringRef.current = false
      canvas.renderAll()
    }
  }))

  if (error) {
    return (
      <div className="flex-1 flex items-center justify-center bg-red-50">
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="text-red-500 text-6xl">⚠️</div>
          <p className="text-red-700 font-semibold">{error}</p>
          <p className="text-red-500 text-sm">Please try refreshing the page.</p>
        </div>
      </div>
    )
  }

  if (!fabricLoaded) {
    return (
      <div className="flex-1 flex items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50 to-purple-50">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-purple-200 border-t-purple-600 rounded-full animate-spin" />
          <p className="text-slate-500">Initializing canvas...</p>
        </div>
      </div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4 }}
      className="flex-1 bg-gradient-to-br from-slate-50 via-blue-50 to-purple-50 flex items-center justify-center p-8 overflow-auto"
    >
      <div className="relative">
        <canvas
          ref={canvasElRef}
          width={1200}
          height={675}
          className="border-2 border-purple-200 rounded-2xl shadow-2xl bg-white"
          style={{ width: '1200px', height: '675px' }}
        />
      </div>
    </motion.div>
  )
})

FabricCanvas.displayName = "FabricCanvas"
