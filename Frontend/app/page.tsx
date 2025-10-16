"use client"

import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { motion } from "framer-motion"
import { Sparkles } from "lucide-react"

export default function Home() {
  const router = useRouter()

  const handleCreateCanvas = () => {
    const canvasId = Math.random().toString(36).substring(7)
    router.push(`/canvas/${canvasId}`)
  }

  return (
    <main className="min-h-screen radiant-bg flex flex-col items-center justify-center px-4 relative overflow-hidden">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <motion.div
          animate={{
            x: [0, 100, 0],
            y: [0, 50, 0],
          }}
          transition={{ duration: 20, repeat: Number.POSITIVE_INFINITY }}
          className="absolute top-10 right-10 w-96 h-96 bg-white/10 rounded-full blur-3xl"
        />
        <motion.div
          animate={{
            x: [0, -100, 0],
            y: [0, -50, 0],
          }}
          transition={{ duration: 25, repeat: Number.POSITIVE_INFINITY }}
          className="absolute bottom-10 left-10 w-96 h-96 bg-white/10 rounded-full blur-3xl"
        />
      </div>

      {/* Content */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="relative z-10 text-center max-w-3xl"
      >
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 3, repeat: Number.POSITIVE_INFINITY, ease: "linear" }}
          className="inline-block mb-6"
        >
          <Sparkles className="w-12 h-12 text-white drop-shadow-lg" />
        </motion.div>

        <h1 className="text-6xl md:text-7xl font-bold text-white mb-6 text-balance drop-shadow-lg">Create & Design</h1>

        <p className="text-xl md:text-2xl text-white/90 mb-12 text-balance drop-shadow-md">
          Unleash your creativity with our powerful 2D canvas editor. Draw, design, and bring your ideas to life.
        </p>

        <motion.div whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.95 }} className="inline-block">
          <Button
            onClick={handleCreateCanvas}
            size="lg"
            className="px-10 py-7 text-lg font-bold rounded-full shadow-2xl hover:shadow-3xl transition-all bg-white text-purple-600 hover:bg-white/95"
          >
            <Sparkles className="w-5 h-5 mr-2" />
            Start Creating Now
          </Button>
        </motion.div>
      </motion.div>

      {/* Footer */}
      <motion.footer
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5, duration: 0.8 }}
        className="absolute bottom-8 text-center text-sm text-white/80 drop-shadow-md"
      >
        <p>Powered by React, Canvas API & Framer Motion</p>
      </motion.footer>
    </main>
  )
}
