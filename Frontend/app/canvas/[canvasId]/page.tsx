"use client"

import { useState, useEffect, useRef, use } from "react"
import { useRouter } from "next/navigation"
import { motion } from "framer-motion"
import { Toolbar } from "@/components/canvas/toolbar"
import { FabricCanvas } from "@/components/canvas/fabric-canvas"
import { saveCanvasData, loadCanvasData, createCanvasDoc, listCanvasVersions, loadCanvasVersion } from "@/lib/firebase"
import { PropertiesPanel } from "@/components/canvas/properties-panel"
import { StatusBar } from "@/components/canvas/status-bar"
import { useToast } from "@/hooks/use-toast"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"

export default function CanvasPage({ params }: { params: Promise<{ canvasId: string }> }) {
  // Unwrap params using React.use() for Next.js 15
  const { canvasId } = use(params)
  const isNewCanvas = canvasId === "new"
  console.log("[CanvasPage] canvasId:", canvasId, "isNewCanvas:", isNewCanvas)
  
  const [selectedObject, setSelectedObject] = useState<any>(null)
  const [zoom, setZoom] = useState(100)
  const [objectCount, setObjectCount] = useState(0)
  const [drawingMode, setDrawingMode] = useState("select")
  const [drawingColor, setDrawingColor] = useState("#000000")
  const [lineWidth, setLineWidth] = useState(2)
  const [initialData, setInitialData] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isHistoryOpen, setIsHistoryOpen] = useState(false)
  const [versions, setVersions] = useState<Array<{ id: string; createdAt: any; thumbnail?: string; hasJSON: boolean }>>([])
  const { toast } = useToast()
  const canvasRef = useRef<any>(null)
  const router = useRouter()

  // Load canvas on mount
  useEffect(() => {
    if (isNewCanvas) {
      setIsLoading(false)
      return // Don't load data for a new canvas
    }

    const load = async () => {
      try {
        const data = await loadCanvasData(canvasId)
        if (data) {
          setInitialData(data)
        } else {
          console.log(`No document found for: ${canvasId}. Starting fresh.`)
        }
      } catch (error) {
        console.error("Load error:", error)
        toast({ title: "Load failed", description: "Could not load canvas data.", variant: "destructive" })
      } finally {
        setIsLoading(false)
      }
    }
    load()
  }, [canvasId, isNewCanvas, toast])

  const handleSave = async () => {
    console.log("[CanvasPage] Save clicked for canvasId:", canvasId, "isNewCanvas:", isNewCanvas)
    try {
      if (!canvasRef.current || !canvasRef.current.toJSON) {
        console.error("[CanvasPage] Canvas ref missing or toJSON not available", canvasRef.current)
        throw new Error("Canvas not ready")
      }
      const fabricJSON = canvasRef.current.toJSON()
      const thumbnail = canvasRef.current.toDataURL()
      console.log("[CanvasPage] toJSON/toDataURL fetched:", {
        hasJSON: !!fabricJSON,
        hasThumb: typeof thumbnail === 'string' && thumbnail.startsWith('data:image'),
        objCount: Array.isArray(fabricJSON?.objects) ? fabricJSON.objects.length : 'n/a'
      })
      if (!fabricJSON) throw new Error("Failed to get canvas data")
      
      if (isNewCanvas) {
        // This is the first save for a new canvas, so create a new document
        console.log("[CanvasPage] Creating new canvas doc...")
        const newId = await createCanvasDoc(fabricJSON, thumbnail)
        console.log("[CanvasPage] Created new canvas with id:", newId)
        toast({ title: "Canvas Saved", description: "Your new artwork has been saved!" })
        // Redirect to the new canvas ID so future saves update the same document
        console.log("[CanvasPage] Navigating to /canvas/" + newId)
        router.replace(`/canvas/${newId}`)
      } else {
        // Update the existing document
        console.log("[CanvasPage] Updating existing canvas doc:", canvasId)
        await saveCanvasData(canvasId, fabricJSON, thumbnail)
        console.log("[CanvasPage] Update completed for:", canvasId)
        toast({ title: "Canvas Updated", description: "Your changes have been saved." })
      }
    } catch (err: any) {
      console.error("[CanvasPage] Save failed:", err)
      toast({ title: "Save failed", description: err?.message ?? String(err), variant: "destructive" })
    }
  }

  const handleUndo = async () => {
    await canvasRef.current?.undo?.()
  }

  const handleRedo = async () => {
    await canvasRef.current?.redo?.()
  }

  const handleClear = async () => {
    canvasRef.current?.clear?.()
    toast({ title: "Canvas cleared", description: "The canvas was cleared. Remember to Save if you want to persist it." })
  }

  const openHistory = async () => {
    try {
      const list = await listCanvasVersions(canvasId)
      setVersions(list)
      setIsHistoryOpen(true)
    } catch (e: any) {
      toast({ title: "Failed to load history", description: e?.message ?? String(e), variant: "destructive" })
    }
  }

  const restoreVersion = async (versionId: string) => {
    try {
      const data = await loadCanvasVersion(canvasId, versionId)
      if (!data) throw new Error("Version not found or has no data")
      // Load onto canvas
      if (canvasRef.current && canvasRef.current.toJSON) {
        // Use the FabricCanvas exposed API: loadFromJSON is internal; we can emulate by using undo/redo stacks approach
        // We'll set initialData state to trigger load effect: simplest path is to setInitialData
        setInitialData(data)
        setIsHistoryOpen(false)
        toast({ title: "Version restored", description: "You can now Save to keep this version as current." })
      }
    } catch (e: any) {
      toast({ title: "Restore failed", description: e?.message ?? String(e), variant: "destructive" })
    }
  }

  return (
    <div className="h-screen flex flex-col bg-gradient-to-br from-slate-900 to-slate-800 overflow-hidden">
      <Toolbar
        onSave={handleSave}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onClear={handleClear}
        onOpenHistory={openHistory}
        onDrawingModeChange={setDrawingMode}
        onColorChange={setDrawingColor}
        onLineWidthChange={setLineWidth}
      />

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Canvas Area */}
        <div className="flex-1 flex flex-col">
          {isLoading ? (
            <div className="flex-1 flex items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50 to-purple-50">
              <div className="flex flex-col items-center gap-4">
                <div className="w-12 h-12 border-4 border-purple-200 border-t-purple-600 rounded-full animate-spin" />
                <p className="text-slate-500">Loading canvas...</p>
              </div>
            </div>
          ) : (
            <FabricCanvas
              ref={canvasRef}
              canvasId={canvasId}
              onObjectSelect={setSelectedObject}
              onObjectCountChange={setObjectCount}
              drawingMode={drawingMode}
              drawingColor={drawingColor}
              lineWidth={lineWidth}
              initialData={initialData}
              onModeChange={(m) => setDrawingMode(m)}
            />
          )}
        </div>

        {/* Properties Panel */}
        {selectedObject && (
          <motion.div
            initial={{ x: 300, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 300, opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="w-80 border-l-4 border-purple-500 bg-slate-800 shadow-2xl"
          >
            <PropertiesPanel object={selectedObject} onObjectChange={setSelectedObject} />
          </motion.div>
        )}
      </div>

      {/* Status Bar */}
      <StatusBar zoom={zoom} objectCount={objectCount} canvasId={canvasId} />

      {/* History Dialog */}
      <Dialog open={isHistoryOpen} onOpenChange={setIsHistoryOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Version History</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4 max-h-[60vh] overflow-auto">
            {versions.length === 0 ? (
              <p className="text-sm text-muted-foreground col-span-2">No versions yet. Use Save to create snapshots.</p>
            ) : (
              versions.map((v) => (
                <button
                  key={v.id}
                  className="border rounded-md overflow-hidden hover:ring-2 hover:ring-purple-500 text-left"
                  onClick={() => restoreVersion(v.id)}
                >
                  {v.thumbnail ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={v.thumbnail} alt="thumbnail" className="w-full aspect-video object-cover" />
                  ) : (
                    <div className="w-full aspect-video bg-slate-200 flex items-center justify-center text-slate-500 text-sm">No thumbnail</div>
                  )}
                  <div className="p-2 text-xs">
                    <div className="font-medium">Snapshot</div>
                    <div className="text-muted-foreground">{v.createdAt?.toDate ? v.createdAt.toDate().toLocaleString() : 'Pending timestamp'}</div>
                  </div>
                </button>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
