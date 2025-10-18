// Frontend Firestore helper for simple save/load of canvas image (dataURL)
import { initializeApp, getApps } from "firebase/app"
import { initializeFirestore, doc, setDoc, getDoc, addDoc, collection, serverTimestamp, getDocs, query, orderBy, limit } from "firebase/firestore"

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
} as const

// Basic runtime guard/logging (helps during local dev if envs are missing)
if (typeof window !== 'undefined') {
  const missing = Object.entries(firebaseConfig)
    .filter(([, v]) => !v)
    .map(([k]) => k)
  if (missing.length) {
    console.warn('[firebase] Missing Firebase env variables:', missing.join(', '))
  }
}

let app: any = null
let db: any = null

function init() {
  if (typeof window === "undefined") return null
  
  // Check if already initialized
  if (app && db) {
    // Already initialized
    return app
  }
  
  // Use existing app if available, otherwise initialize
  const existingApps = getApps()
  app = existingApps.length > 0 ? existingApps[0] : initializeApp(firebaseConfig)
  if (existingApps.length > 0) {
    console.log("[firebase] Using existing Firebase app")
  } else {
    console.log("[firebase] Initialized new Firebase app")
  }
  
  // Initialize Firestore with long-polling to avoid WebChannel streaming errors
  // This prevents the "Unknown SID" 400 error
  if (!db) {
    db = initializeFirestore(app, {
      experimentalForceLongPolling: true,
    })
    console.log("[firebase] Firestore initialized (forceLongPolling=true)")
  }
  
  return app
}

export async function createCanvasDoc(fabricJSON: any, thumbnailUrl: string) {
  init()
  if (!db) throw new Error("Firestore not initialized")
  console.log("[firebase] createCanvasDoc: saving new doc with thumbnail?", !!thumbnailUrl)
  // Firestore does not support nested arrays inside arrays; serialize Fabric JSON
  const fabricJSONString = JSON.stringify(fabricJSON)
  const ref = await addDoc(collection(db, "canvases"), { 
    createdAt: serverTimestamp(), 
    data: { fabricJSON: fabricJSONString, thumbnail: thumbnailUrl },
  })
  console.log("[firebase] createCanvasDoc: created id", ref.id)
  try {
    // Also create an initial version entry
    await addDoc(collection(db, "canvases", ref.id, "versions"), {
      createdAt: serverTimestamp(),
      data: { fabricJSON: fabricJSONString, thumbnail: thumbnailUrl }
    })
    console.log("[firebase] createCanvasDoc: initial version saved")
  } catch (e) {
    console.warn("[firebase] createCanvasDoc: failed to save initial version", e)
  }
  return ref.id
}

export async function saveCanvasImage(canvasId: string, dataUrl: string) {
  init()
  if (!db) throw new Error("Firestore not initialized")
  console.log("Saving canvas:", canvasId, "Data URL length:", dataUrl.length)
  const dref = doc(db, "canvases", canvasId)
  await setDoc(dref, { updatedAt: serverTimestamp(), data: { image: dataUrl } }, { merge: true })
  console.log("Canvas saved successfully")
}

export async function saveCanvasData(canvasId: string, fabricJSON: any, thumbnailUrl?: string) {
  init()
  if (!db) throw new Error("Firestore not initialized")
  console.log("[firebase] saveCanvasData:", canvasId, "objs:", Array.isArray(fabricJSON?.objects) ? fabricJSON.objects.length : 'n/a')
  // Firestore does not support nested arrays inside arrays; serialize Fabric JSON
  const fabricJSONString = JSON.stringify(fabricJSON)
  const dref = doc(db, "canvases", canvasId)
  await setDoc(
    dref,
    {
      updatedAt: serverTimestamp(),
      data: { fabricJSON: fabricJSONString, thumbnail: thumbnailUrl || null },
    },
    { merge: true }
  )
  console.log("[firebase] saveCanvasData: success for", canvasId)
  try {
    // Append a new version snapshot
    const versionsCol = collection(db, "canvases", canvasId, "versions")
    // Load latest version to avoid duplicate snapshots
    const latestQ = query(versionsCol, orderBy("createdAt", "desc"), limit(1))
    const latestSnap = await getDocs(latestQ)
    let shouldSave = true
    latestSnap.forEach((docSnap) => {
      const data = (docSnap.data() as any)?.data
      const lastJSON = typeof data?.fabricJSON === 'string' ? data.fabricJSON : JSON.stringify(data?.fabricJSON ?? {})
      if (lastJSON === fabricJSONString) {
        shouldSave = false
      }
    })
    if (shouldSave) {
      await addDoc(versionsCol, {
        createdAt: serverTimestamp(),
        data: { fabricJSON: fabricJSONString, thumbnail: thumbnailUrl || null }
      })
      console.log("[firebase] saveCanvasData: version snapshot saved for", canvasId)
    } else {
      console.log("[firebase] saveCanvasData: skipped snapshot (no changes)")
    }
  } catch (e) {
    console.warn("[firebase] saveCanvasData: failed to save version snapshot", e)
  }
}

export async function loadCanvasImage(canvasId: string) {
  init()
  if (!db) throw new Error("Firestore not initialized")
  console.log("Loading canvas from Firestore:", canvasId)
  const dref = doc(db, "canvases", canvasId)
  const snap = await getDoc(dref)
  if (!snap.exists()) {
    console.log("No document found for:", canvasId)
    return null
  }
  const payload = snap.data()?.data
  const imageData = payload?.image ?? null
  console.log("Loaded image data:", imageData ? `${imageData.substring(0, 50)}...` : "null")
  return imageData
}

export async function loadCanvasData(canvasId: string) {
  init()
  if (!db) throw new Error("Firestore not initialized")
  console.log("[firebase] loadCanvasData:", canvasId)
  const dref = doc(db, "canvases", canvasId)
  const snap = await getDoc(dref)
  if (!snap.exists()) {
    console.log("[firebase] loadCanvasData: no doc for", canvasId)
    return null
  }
  const payload = snap.data()?.data
  // Support both new schema (data.fabricJSON) and legacy (data is Fabric JSON)
  let fabricJSON = payload?.fabricJSON ?? null
  // If stored as string (new format), parse it
  if (typeof fabricJSON === 'string') {
    try {
      fabricJSON = JSON.parse(fabricJSON)
    } catch (e) {
      console.error("[firebase] loadCanvasData: failed to parse fabricJSON string", e)
      fabricJSON = null
    }
  }
  if (!fabricJSON && payload && typeof payload === 'object') {
    if ((payload as any).objects || (payload as any).version) {
      fabricJSON = payload
    }
  }
  console.log("[firebase] loadCanvasData: ", fabricJSON ? "ok" : "null")
  return fabricJSON
}

export async function listCanvasVersions(canvasId: string) {
  init()
  if (!db) throw new Error("Firestore not initialized")
  console.log("[firebase] listCanvasVersions:", canvasId)
  const versionsCol = collection(db, "canvases", canvasId, "versions")
  const q = query(versionsCol, orderBy("createdAt", "desc"))
  const snapshot = await getDocs(q)
  const items: Array<{ id: string; createdAt: any; thumbnail?: string; hasJSON: boolean }> = []
  snapshot.forEach((docSnap) => {
    const data = docSnap.data() as any
    const payload = data?.data || {}
    items.push({
      id: docSnap.id,
      createdAt: data?.createdAt ?? null,
      thumbnail: payload?.thumbnail ?? undefined,
      hasJSON: !!payload?.fabricJSON
    })
  })
  console.log("[firebase] listCanvasVersions: found", items.length)
  return items
}

export async function loadCanvasVersion(canvasId: string, versionId: string) {
  init()
  if (!db) throw new Error("Firestore not initialized")
  const vref = doc(db, "canvases", canvasId, "versions", versionId)
  const snap = await getDoc(vref)
  if (!snap.exists()) return null
  const payload = (snap.data() as any)?.data
  let fabricJSON = payload?.fabricJSON ?? null
  if (typeof fabricJSON === 'string') {
    try { fabricJSON = JSON.parse(fabricJSON) } catch { fabricJSON = null }
  }
  return fabricJSON
}

export default { init, createCanvasDoc, saveCanvasImage, saveCanvasData, loadCanvasImage, loadCanvasData, listCanvasVersions, loadCanvasVersion }
