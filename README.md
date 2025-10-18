# 2D Canvas (Next.js + Fabric.js)

A Paint-like drawing app built with Next.js 15, React, and Fabric.js. Draw with pen, eraser, shapes, and text; undo/redo; and persist canvases to Firestore with version history and thumbnails.

## Features

- Drawing tools
  - Pen with color and width
  - Line tool with 45° snapping (hold Shift)
  - Rectangle and Circle with Shift to constrain to square/circle
  - Text placement and inline editing
  - Eraser: native Fabric EraserBrush when available, or white-paint fallback
- Selection and transform in Select mode (move/resize/rotate)
- Keyboard shortcuts
  - Ctrl/Cmd+Z = Undo
  - Ctrl/Cmd+Y or Ctrl/Cmd+Shift+Z = Redo
  - Delete = Delete selected
- History stack: robust undo/redo with snapshot baselines
- Save/Load to Firestore for persistence
  - New canvas routes to `/canvas/new`; first Save creates a real document ID and navigates
  - Subsequent Saves update the same ID (no duplicates)
  - Version history: every Save creates a snapshot (skips duplicates when no changes)
  - Restore a previous version from the History dialog
- Clear canvas action (keeps white background)
- Status bar with zoom, object count, and current canvas ID

## Tech Stack

- Next.js 15 (App Router), React 19, TypeScript
- Fabric.js 6
- Tailwind CSS, Radix UI, Framer Motion, lucide-react
- Firebase/Firestore (Web v12) with long-polling enabled for reliability

## Project Structure

- `app/canvas/[canvasId]/page.tsx` – Canvas page, Save/Load/History wiring
- `components/canvas/fabric-canvas.tsx` – Fabric.js integration, tools, history, shortcuts
- `components/canvas/toolbar.tsx` – Tool/action bar (Save, Undo/Redo, Clear, History)
- `components/canvas/status-bar.tsx` – Footer showing canvas info
- `lib/firebase.ts` – Firestore init and helpers (create, save, load, list versions)

## Getting Started

1) Install dependencies

```powershell
pnpm install
```

2) Configure environment variables

Create `.env.local` based on `.env.local.example`:

```
NEXT_PUBLIC_FIREBASE_API_KEY=your-api-key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=000000000000
NEXT_PUBLIC_FIREBASE_APP_ID=1:000000000000:web:xxxxxxxxxxxxxxxxxxxxxx
NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID=G-XXXXXXXXXX
```

Note: `.env.local` is gitignored. Only expose the NEXT_PUBLIC_ keys needed for client-side Firebase initialization.

3) Run the app

```powershell
pnpm dev
```

Open http://localhost:3000 and navigate to `/canvas/new` to start a new canvas.

## Usage Tips

- Tools: Use the toolbar to switch between Select, Pen, Line, Rectangle, Circle, Text, and Eraser.
- Drawing constraints: Hold Shift for 45° snap (Line) and to constrain Rectangle/Circle.
- Pen+Shift: While in Pen mode, holding Shift draws a straight segment.
- Save: Creates/updates the Firestore document. First Save on `/canvas/new` creates a new doc ID and navigates to `/canvas/<id>`.
- Clear: Wipes objects and resets the canvas while keeping a white background (to avoid transparency issues).
- History: Opens a dialog listing saved versions. Restoring a version loads it into the canvas; Save again to make it current.

## Firestore Schema

Collection: `canvases`
- Document fields:
  - `createdAt`: serverTimestamp
  - `updatedAt`: serverTimestamp
  - `data.fabricJSON`: string (serialized Fabric JSON)
  - `data.thumbnail`: string (data URL)
- Subcollection: `versions`
  - Each snapshot has:
    - `createdAt`: serverTimestamp
    - `data.fabricJSON`: string (serialized Fabric JSON)
    - `data.thumbnail`: string (data URL)

Notes
- We store Fabric JSON as a string to avoid Firestore nested-arrays limitations.
- On Save, we compare against the latest version and skip creating a snapshot if there are no changes.

## API Endpoints

There are currently no custom Next.js API routes. The app uses Firestore directly from the client via `lib/firebase.ts`.

If you later add server actions or API routes, document them here with method, path, and payload/response examples.

## Screenshots

Yes, screenshots help! You can:
- Add images to `public/` and reference them in this README: `![alt text](/screenshot.png)`
- Or create a `docs/` folder and store screenshots there.

Suggested shots:
- Toolbar with tools and canvas area
- Drawing examples (pen, shapes, text)
- Eraser in action (background remains white)
- History dialog and restoring a version
- Firestore console view of a saved document (redacting IDs if needed)

## Troubleshooting

- Eraser reveals page background:
  - We pin the canvas background to white; ensure you’re on latest code. If you intentionally want transparency, we can add a Background toggle.
- Save creates duplicated versions:
  - We compare the current Fabric JSON to the latest version and skip identical snapshots. Ensure you Saved after making actual changes.
- Firestore errors about nested arrays:
  - Fixed by serializing Fabric JSON to a string before saving.
- Network issues with Firestore streaming:
  - We enable `experimentalForceLongPolling: true` in Firestore init.

## Roadmap / Ideas

- Optional auto-save after restoring a version
- Keyboard shortcuts for Clear and History
- Version history pagination for large projects
- Export as PNG/JPEG/SVG

## License

This project is for educational/demo purposes. Add a proper license if you plan to distribute.
