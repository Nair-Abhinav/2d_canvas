"use client"

import type React from "react"

import { useEffect, useRef, useState } from "react"
import { motion } from "framer-motion"

interface CanvasAreaProps {
  canvasId: string
  onObjectSelect: (object: any) => void
  onZoomChange: (zoom: number) => void
  onObjectCountChange: (count: number) => void
  drawingMode?: string
  drawingColor?: string
  lineWidth?: number
  initialImage?: string | null
}

import { forwardRef, useImperativeHandle } from "react"

export const CanvasArea = forwardRef(
  (
    {
      canvasId,
      onObjectSelect,
      onZoomChange,
      onObjectCountChange,
      drawingMode = "pen",
      drawingColor = "#000000",
      lineWidth = 2,
      initialImage = null,
    }: CanvasAreaProps,
    ref: React.Ref<any>
  ) => {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isDrawing, setIsDrawing] = useState(false)
  const lastX = useRef(0)
  const lastY = useRef(0)
  const pointsRef = useRef<Array<{ x: number; y: number }>>([])
  const startRef = useRef<{ x: number; y: number } | null>(null)
  const snapshotRef = useRef<ImageData | null>(null)

  useEffect(() => {
    setIsLoading(false)
  }, [])

  // Initialize canvas size and background (only once)
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const container = containerRef.current
    if (!container) return

    const dpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1
    const width = container.clientWidth
    const height = container.clientHeight

    // Set the internal pixel size multiplied by DPR for crisp rendering
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)

    // Keep CSS size in layout pixels
    canvas.style.width = `${width}px`
    canvas.style.height = `${height}px`

    const ctx = canvas.getContext("2d")
    if (!ctx) return

    // Use internal pixel coordinates (no transform)
    ctx.imageSmoothingEnabled = true

    // Initialize background using internal pixels
    ctx.fillStyle = "white"
    ctx.fillRect(0, 0, canvas.width, canvas.height)
  }, [])

  // Load initial image when it becomes available
  useEffect(() => {
    console.log("Image loading effect triggered, initialImage:", initialImage ? "exists" : "null")
    
    if (!initialImage) {
      console.log("No initial image, skipping...")
      return
    }
    
    const canvas = canvasRef.current
    if (!canvas) {
      console.log("Canvas ref not available")
      return
    }
    
    const ctx = canvas.getContext("2d")
    if (!ctx) {
      console.log("Canvas context not available")
      return
    }

    console.log("Drawing initial image to canvas... Canvas size:", canvas.width, "x", canvas.height)
    const img = new Image()
    img.onload = () => {
      console.log("Image loaded, dimensions:", img.width, "x", img.height)
      // Clear and redraw
      ctx.fillStyle = "white"
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      // Draw image to fill canvas
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      console.log("Initial image drawn successfully to canvas")
    }
    img.onerror = (e) => {
      console.error("Failed to load initial image:", e)
    }
    img.src = initialImage
  }, [initialImage])

  // Expose a helper to get the canvas as dataURL (internal pixel buffer)
  const getCanvasDataUrl = () => {
    const canvas = canvasRef.current
    if (!canvas) return null
    const dataUrl = canvas.toDataURL("image/png")
    return dataUrl
  }

  useImperativeHandle(ref, () => ({
    toDataUrl: getCanvasDataUrl,
  }))

  // Map pointer coordinates (clientX/clientY) to canvas internal pixel coordinates
  const getPos = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current
    if (!canvas) return { x: 0, y: 0 }
    const rect = canvas.getBoundingClientRect()
    const x = clientX - rect.left
    const y = clientY - rect.top
    // Map CSS pixels -> internal canvas pixels
    const mappedX = (x * canvas.width) / rect.width
    const mappedY = (y * canvas.height) / rect.height
    return { x: mappedX, y: mappedY }
  }

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return
    (e.target as Element).setPointerCapture(e.pointerId)

    const p = getPos(e.clientX, e.clientY)

    setIsDrawing(true)
    lastX.current = p.x
    lastY.current = p.y
    pointsRef.current = [{ x: p.x, y: p.y }]
    startRef.current = { x: p.x, y: p.y }

    // Save snapshot for shape preview
    const ctx = canvas.getContext("2d")
    if (ctx) {
      try {
        snapshotRef.current = ctx.getImageData(0, 0, canvas.width, canvas.height)
      } catch {
        snapshotRef.current = null
      }
    }
    // If text mode, prompt and draw immediately
    if (drawingMode === "text") {
      const text = prompt("Enter text:")
      if (text) {
        const ctx = canvas.getContext("2d")
        if (ctx) {
          // Use mapped coords and scale font by DPR
          const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1
          ctx.fillStyle = drawingColor
          ctx.font = `${Math.round(16 * dpr)}px sans-serif`
          // Draw text at clicked position
          ctx.fillText(text, p.x, p.y)
        }
      }
    }
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    const p = getPos(e.clientX, e.clientY)
    const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1

    ctx.strokeStyle = drawingColor
    ctx.fillStyle = drawingColor
    ctx.lineWidth = Math.max(1, (lineWidth || 2) * dpr)
    ctx.lineCap = "round"
    ctx.lineJoin = "round"
    
    // For eraser, switch composite operation
    if (drawingMode === "eraser") {
      ctx.globalCompositeOperation = 'destination-out'
      ctx.strokeStyle = 'rgba(0,0,0,1)'
    } else {
      ctx.globalCompositeOperation = 'source-over'
    }

    if (drawingMode === "pen" || drawingMode === "eraser") {
      // Midpoint smoothing algorithm for nicer curves
      pointsRef.current.push({ x: p.x, y: p.y })
      const pts = pointsRef.current
      if (pts.length >= 3) {
        const prev = pts[pts.length - 3]
        const mid = pts[pts.length - 2]
        const curr = pts[pts.length - 1]
        const mx = (mid.x + curr.x) / 2
        const my = (mid.y + curr.y) / 2
        ctx.beginPath()
        // Snap to half-pixel when lineWidth is odd to make 1px lines crisp
        const snap = (v: number) => Math.round(v) + 0.5
        ctx.moveTo(snap(prev.x), snap(prev.y))
        ctx.quadraticCurveTo(snap(mid.x), snap(mid.y), snap(mx), snap(my))
        ctx.stroke()
      } else {
        ctx.beginPath()
        ctx.moveTo(Math.round(lastX.current) + 0.5, Math.round(lastY.current) + 0.5)
        ctx.lineTo(Math.round(p.x) + 0.5, Math.round(p.y) + 0.5)
        ctx.stroke()
      }

      lastX.current = p.x
      lastY.current = p.y
    } else if (drawingMode === "rectangle" || drawingMode === "circle") {
      // For shapes, restore snapshot and draw preview
      if (snapshotRef.current) {
        ctx.putImageData(snapshotRef.current, 0, 0)
      }

      const start = startRef.current
      if (!start) return
      const w = p.x - start.x
      const h = p.y - start.y

      ctx.beginPath()
      if (drawingMode === "rectangle") {
        ctx.strokeRect(start.x, start.y, w, h)
      } else {
        const cx = start.x + w / 2
        const cy = start.y + h / 2
        const rx = Math.abs(w / 2)
        const ry = Math.abs(h / 2)
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2)
        ctx.stroke()
      }
    }
    // Reset composite back to default after drawing
    ctx.globalCompositeOperation = 'source-over'
  }

  const handlePointerUp = (e?: React.PointerEvent<HTMLCanvasElement> | MouseEvent) => {
    const canvas = canvasRef.current
    if (!canvas) return
    setIsDrawing(false)
    pointsRef.current = []
    startRef.current = null
    snapshotRef.current = null
    // Release pointer capture if we can
    try {
      if (e && 'pointerId' in e && (e as any).pointerId) {
        ;(e?.target as Element)?.releasePointerCapture((e as any).pointerId)
      }
    } catch {}
  }

  const handleClearCanvas = () => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext("2d")
    if (!ctx) return

    ctx.fillStyle = "white"
    ctx.fillRect(0, 0, canvas.width, canvas.height)
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4 }}
      className="flex-1 bg-gradient-to-br from-slate-50 via-blue-50 to-purple-50 flex items-center justify-center p-8 overflow-auto"
    >
      {isLoading ? (
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-purple-200 border-t-purple-600 rounded-full animate-spin" />
          <p className="text-slate-500">Loading canvas...</p>
        </div>
      ) : (
        <div
          ref={containerRef}
          className="w-full max-w-5xl aspect-video bg-white rounded-2xl shadow-2xl border-2 border-purple-200 overflow-hidden relative"
        >
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onPointerLeave={handlePointerUp}
            className="w-full h-full cursor-crosshair"
          />

          {/* Clear button overlay */}
          <button
            onClick={handleClearCanvas}
            className="absolute top-4 right-4 px-3 py-1 bg-red-500 text-white text-sm rounded-lg hover:bg-red-600 transition-colors shadow-lg z-10"
          >
            Clear
          </button>
        </div>
      )}
    </motion.div>
  )
});
