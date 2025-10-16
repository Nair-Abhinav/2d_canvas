"use client"

import { motion } from "framer-motion"

interface StatusBarProps {
  zoom: number
  objectCount: number
}

export function StatusBar({ zoom, objectCount }: StatusBarProps) {
  return (
    <motion.div
      initial={{ y: 60 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.4 }}
      className="bg-card border-t border-border px-4 py-2 flex items-center justify-between text-sm text-muted-foreground"
    >
      <div className="flex items-center gap-6">
        <span>Zoom: {zoom}%</span>
        <span>Objects: {objectCount}</span>
      </div>
      <div className="text-xs">
        Canvas ID: <span className="font-mono text-foreground">canvas-{Math.random().toString(36).substring(7)}</span>
      </div>
    </motion.div>
  )
}
