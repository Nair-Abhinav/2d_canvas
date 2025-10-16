"use client"

import { useState } from "react"
import { motion } from "framer-motion"
import { Toolbar } from "@/components/canvas/toolbar"
import { CanvasArea } from "@/components/canvas/canvas-area"
import { PropertiesPanel } from "@/components/canvas/properties-panel"
import { StatusBar } from "@/components/canvas/status-bar"
import { useToast } from "@/hooks/use-toast"

export default function CanvasPage({ params }: { params: { canvasId: string } }) {
  const [selectedObject, setSelectedObject] = useState<any>(null)
  const [zoom, setZoom] = useState(100)
  const [objectCount, setObjectCount] = useState(0)
  const [drawingMode, setDrawingMode] = useState("pen")
  const [drawingColor, setDrawingColor] = useState("#000000")
  const [lineWidth, setLineWidth] = useState(2)
  const { toast } = useToast()

  const handleSave = () => {
    toast({
      title: "Canvas Saved",
      description: "Your artwork has been saved successfully!",
    })
  }

  return (
    <div className="h-screen flex flex-col bg-gradient-to-br from-slate-900 to-slate-800 overflow-hidden">
      <Toolbar
        onSave={handleSave}
        onDrawingModeChange={setDrawingMode}
        onColorChange={setDrawingColor}
        onLineWidthChange={setLineWidth}
      />

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Canvas Area */}
        <div className="flex-1 flex flex-col">
          <CanvasArea
            canvasId={params.canvasId}
            onObjectSelect={setSelectedObject}
            onZoomChange={setZoom}
            onObjectCountChange={setObjectCount}
            drawingMode={drawingMode}
            drawingColor={drawingColor}
            lineWidth={lineWidth}
          />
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
      <StatusBar zoom={zoom} objectCount={objectCount} />
    </div>
  )
}
