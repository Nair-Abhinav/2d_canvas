"use client"

import { Button } from "@/components/ui/button"
import { Square, Circle, Type, Pen, Save, Menu, Undo2, Redo2, Eraser, MousePointer2, Slash, Trash2, History } from "lucide-react"
import { useState } from "react"
import { motion } from "framer-motion"

interface ToolbarProps {
  onSave: () => void
  onDrawingModeChange?: (mode: string) => void
  onColorChange?: (color: string) => void
  onLineWidthChange?: (w: number) => void
  onUndo?: () => void
  onRedo?: () => void
  onClear?: () => void
  onOpenHistory?: () => void
}

export function Toolbar({ onSave, onDrawingModeChange, onColorChange, onLineWidthChange, onUndo, onRedo, onClear, onOpenHistory }: ToolbarProps) {
  const [activeTool, setActiveTool] = useState<string>("select")
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [drawingColor, setDrawingColor] = useState("#000000")
  const [lineWidth, setLineWidth] = useState(2)

  const tools = [
    { id: "select", label: "Select", icon: MousePointer2 },
    { id: "pen", label: "Pen", icon: Pen },
    { id: "line", label: "Line", icon: Slash },
    { id: "eraser", label: "Eraser", icon: Eraser },
    { id: "rectangle", label: "Rectangle", icon: Square },
    { id: "circle", label: "Circle", icon: Circle },
    { id: "text", label: "Text", icon: Type },
  ]

  const handleToolChange = (toolId: string) => {
    setActiveTool(toolId)
    onDrawingModeChange?.(toolId)
  }

  const handleColorChange = (color: string) => {
    setDrawingColor(color)
    onColorChange?.(color)
  }

  const handleLineWidthChange = (w: number) => {
    setLineWidth(w)
    onLineWidthChange?.(w)
  }

  return (
    <motion.div
      initial={{ y: -80 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.4 }}
      className="sticky top-0 z-40 bg-gradient-to-r from-purple-600 to-blue-600 border-b-4 border-purple-700 shadow-lg"
    >
      <div className="px-4 py-4 flex items-center justify-between gap-4">
        {/* Left: Logo */}
        <motion.div whileHover={{ scale: 1.05 }} className="flex items-center gap-3 cursor-pointer">
          <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center shadow-lg">
            <span className="text-purple-600 font-bold text-lg">✨</span>
          </div>
          <span className="font-bold text-white hidden sm:inline text-lg">Canvas Studio</span>
        </motion.div>

        {/* Center: Tools (Desktop) */}
        <div className="hidden md:flex items-center gap-2 bg-white/20 rounded-xl p-2 backdrop-blur-sm">
          {tools.map((tool) => {
            const Icon = tool.icon
            return (
              <motion.button
                key={tool.id}
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => handleToolChange(tool.id)}
                className={`p-2 rounded-lg transition-all ${
                  activeTool === tool.id ? "bg-white text-purple-600 shadow-lg" : "text-white hover:bg-white/20"
                }`}
                title={tool.label}
              >
                <Icon className="w-5 h-5" />
              </motion.button>
            )
          })}
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-2">
          {/* Color Picker */}
          <div className="hidden sm:flex items-center gap-2 bg-white/20 rounded-lg p-2 backdrop-blur-sm">
            <input
              type="color"
              value={drawingColor}
              onChange={(e) => handleColorChange(e.target.value)}
              className="w-8 h-8 rounded cursor-pointer border-2 border-white shadow-lg"
              title="Color picker"
            />
            <div className="flex items-center gap-2 px-2">
              <label className="text-white text-sm">Size</label>
              <input
                type="range"
                min={1}
                max={20}
                value={lineWidth}
                onChange={(e) => handleLineWidthChange(Number(e.target.value))}
                className="w-24"
                title="Line width"
              />
            </div>
          </div>

          {/* Undo/Redo */}
          <Button onClick={onUndo} variant="ghost" size="sm" className="hidden sm:inline-flex text-white hover:bg-white/20" title="Undo">
            <Undo2 className="w-4 h-4" />
          </Button>
          <Button onClick={onRedo} variant="ghost" size="sm" className="hidden sm:inline-flex text-white hover:bg-white/20" title="Redo">
            <Redo2 className="w-4 h-4" />
          </Button>

          {/* History */}
          <Button onClick={onOpenHistory} variant="ghost" size="sm" className="hidden sm:inline-flex text-white hover:bg-white/20" title="History">
            <History className="w-4 h-4" />
          </Button>

          {/* Clear */}
          <Button onClick={onClear} variant="ghost" size="sm" className="hidden sm:inline-flex text-white hover:bg-white/20" title="Clear canvas">
            <Trash2 className="w-4 h-4" />
          </Button>

          {/* Save Button */}
          <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
            <Button
              onClick={onSave}
              size="sm"
              className="hidden sm:inline-flex bg-white text-purple-600 hover:bg-white/90 font-semibold shadow-lg"
            >
              <Save className="w-4 h-4 mr-2" />
              Save
            </Button>
          </motion.div>

          {/* Mobile Menu */}
          <Button
            variant="ghost"
            size="sm"
            className="md:hidden text-white hover:bg-white/20"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          >
            <Menu className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Mobile Menu */}
      {isMobileMenuOpen && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          className="md:hidden border-t-2 border-purple-700 bg-purple-700/50 backdrop-blur-sm p-3 flex flex-wrap gap-2"
        >
          {tools.map((tool) => {
            const Icon = tool.icon
            return (
              <Button
                key={tool.id}
                variant={activeTool === tool.id ? "default" : "outline"}
                size="sm"
                onClick={() => {
                  handleToolChange(tool.id)
                  setIsMobileMenuOpen(false)
                }}
                className={activeTool === tool.id ? "bg-white text-purple-600" : "text-white border-white"}
              >
                <Icon className="w-4 h-4 mr-2" />
                {tool.label}
              </Button>
            )
          })}

          {/* Mobile Undo/Redo/Save */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              onUndo?.()
              setIsMobileMenuOpen(false)
            }}
            className="text-white border-white"
          >
            <Undo2 className="w-4 h-4 mr-2" />
            Undo
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              onRedo?.()
              setIsMobileMenuOpen(false)
            }}
            className="text-white border-white"
          >
            <Redo2 className="w-4 h-4 mr-2" />
            Redo
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              onOpenHistory?.()
              setIsMobileMenuOpen(false)
            }}
            className="text-white border-white"
          >
            <History className="w-4 h-4 mr-2" />
            History
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              onClear?.()
              setIsMobileMenuOpen(false)
            }}
            className="text-white border-white"
          >
            <Trash2 className="w-4 h-4 mr-2" />
            Clear
          </Button>
          <Button
            variant="default"
            size="sm"
            onClick={() => {
              onSave?.()
              setIsMobileMenuOpen(false)
            }}
            className="bg-white text-purple-600"
          >
            <Save className="w-4 h-4 mr-2" />
            Save
          </Button>
        </motion.div>
      )}
    </motion.div>
  )
}
