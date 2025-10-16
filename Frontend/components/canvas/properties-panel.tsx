"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { X } from "lucide-react"
import { motion } from "framer-motion"

interface PropertiesPanelProps {
  object: any
  onObjectChange: (object: any) => void
}

export function PropertiesPanel({ object, onObjectChange }: PropertiesPanelProps) {
  const [color, setColor] = useState("#000000")
  const [fontSize, setFontSize] = useState(16)

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="h-full flex flex-col"
    >
      {/* Header */}
      <div className="px-4 py-3 border-b border-border flex items-center justify-between">
        <h3 className="font-semibold text-foreground">Properties</h3>
        <Button variant="ghost" size="sm" onClick={() => onObjectChange(null)}>
          <X className="w-4 h-4" />
        </Button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Color */}
        <div>
          <label className="text-sm font-medium text-foreground block mb-2">Color</label>
          <div className="flex gap-2">
            <input
              type="color"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              className="w-12 h-10 rounded cursor-pointer border border-border"
            />
            <input
              type="text"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              className="flex-1 px-3 py-2 border border-border rounded-md text-sm bg-input text-foreground"
            />
          </div>
        </div>

        {/* Font Size */}
        <div>
          <label className="text-sm font-medium text-foreground block mb-2">Font Size</label>
          <div className="flex items-center gap-2">
            <input
              type="range"
              min="8"
              max="72"
              value={fontSize}
              onChange={(e) => setFontSize(Number(e.target.value))}
              className="flex-1"
            />
            <span className="text-sm font-medium text-muted-foreground w-12">{fontSize}px</span>
          </div>
        </div>

        {/* Position */}
        <div>
          <label className="text-sm font-medium text-foreground block mb-2">Position</label>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              placeholder="X"
              className="px-3 py-2 border border-border rounded-md text-sm bg-input text-foreground"
            />
            <input
              type="number"
              placeholder="Y"
              className="px-3 py-2 border border-border rounded-md text-sm bg-input text-foreground"
            />
          </div>
        </div>

        {/* Size */}
        <div>
          <label className="text-sm font-medium text-foreground block mb-2">Size</label>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              placeholder="Width"
              className="px-3 py-2 border border-border rounded-md text-sm bg-input text-foreground"
            />
            <input
              type="number"
              placeholder="Height"
              className="px-3 py-2 border border-border rounded-md text-sm bg-input text-foreground"
            />
          </div>
        </div>
      </div>
    </motion.div>
  )
}
