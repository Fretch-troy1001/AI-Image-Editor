# AI Image Editor — Design Spec

## Goal

A single-page web app for AI image generation and precision editing using Google's Nano Banana (Gemini API), featuring canvas annotation tools, reference image support, and version history.

## Problem

Nano Banana deviates too much from the original image when given text-only edit instructions. Users need **visual precision control** — the ability to mark exactly what should change on an image — so the AI leaves everything else untouched. Existing tools (like Google AI Studio) offer this but lack a dedicated, streamlined editing workflow with version history and multi-project support.

## Users

Primary user: the developer (personal tool). No authentication required. API key stored server-side in `.env`.

## Approach

React + Node.js single-page app with a tabbed multi-project workspace. Each project has an independent canvas, annotation tools, prompt input, reference image attachments, and a linear version timeline. The backend proxies Gemini API calls to protect the API key.

### Why This Approach

- **Web app** — no install friction, HTML5 Canvas provides rich drawing APIs
- **React** — component model fits the tabbed workspace well
- **Node.js backend** — lightweight proxy for Gemini API, keeps API key secure
- **Canvas annotations sent as image** — annotations are flattened onto the image before sending to Nano Banana, so the AI sees exactly what the user marked

### Gemini API — Nano Banana Specification

**Model ID:** `gemini-3.1-flash-image-preview` (Nano Banana 2 — latest, fastest)
**SDK:** `@google/genai` (Google GenAI JavaScript SDK)
**API Key:** Stored in `server/.env` as `GEMINI_API_KEY`

**Request format (via SDK):**
```javascript
import { GoogleGenAI } from "@google/genai";
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// Text-to-image
const response = await ai.models.generateContent({
  model: "gemini-3.1-flash-image-preview",
  contents: "prompt text here",
  config: {
    responseModalities: ["TEXT", "IMAGE"],
    imageConfig: { aspectRatio: "16:9", imageSize: "2K" }
  }
});

// Image editing — send annotated image + original + references + prompt
const response = await ai.models.generateContent({
  model: "gemini-3.1-flash-image-preview",
  contents: [
    { text: "Edit instruction here" },
    { inlineData: { mimeType: "image/png", data: annotatedImageBase64 } },
    { inlineData: { mimeType: "image/png", data: originalImageBase64 } },
    // ...additional reference images
  ],
  config: { responseModalities: ["TEXT", "IMAGE"] }
});
```

**Response:** `response.candidates[0].content.parts[]` — each part is either `{ text }` or `{ inlineData: { mimeType, data } }` (base64 image).

**Annotation strategy:** Send **both** the annotated image (with user's marks visible) AND the clean original image. The prompt instructs Nano Banana: "The first image shows annotations marking what to change. The second image is the clean original. Only modify the marked areas." This gives maximum precision — the AI sees the marks for guidance but has the clean original to preserve unchanged areas.

**Limits:**
- Up to 14 reference images per request (including annotated + original)
- Supported aspect ratios: 1:1, 1:4, 2:3, 3:2, 4:3, 16:9
- Image sizes: 512, 1K, 2K, 4K
- Max input image: ~20MB per image (API limit)
- All generated images include SynthID watermarks

### Storage Strategy

**IndexedDB** (via `idb` library) for all image data — base64 images are too large for localStorage (5-10MB limit).

| Store | Key | Data |
|-------|-----|------|
| `projects` | project ID | Project metadata (name, version index, timestamps) |
| `versions` | version ID | Full version data (imageData, thumbnail, prompt, refs) |

**localStorage** — only lightweight UI state: active tab ID, tool settings, tab order.

**Version cap:** 50 versions per project. When exceeded, oldest versions auto-pruned (user warned via toast).

**Thumbnails:** Generated client-side by drawing the result image onto a 160x120 offscreen canvas and exporting as JPEG (quality 0.6).

## Architecture

### Frontend (React + Vite)

```
src/
├── components/
│   ├── App.tsx                  # Root component
│   ├── TabBar.tsx               # Project tabs (create, switch, close)
│   ├── Canvas/
│   │   ├── ImageCanvas.tsx      # Main canvas (Fabric.js) for image display + annotation
│   │   ├── Toolbar.tsx          # Drawing tools (brush, rectangle, circle, text, eraser)
│   │   └── ToolSettings.tsx     # Active tool options (size, color, opacity)
│   ├── PromptBar/
│   │   ├── PromptInput.tsx      # Text input for AI instructions
│   │   ├── ReferenceImages.tsx  # Upload/paste reference images panel
│   │   └── GenerateButton.tsx   # Submit to AI
│   ├── Timeline/
│   │   ├── VersionTimeline.tsx  # Horizontal filmstrip of version thumbnails
│   │   └── VersionThumb.tsx     # Individual version thumbnail
│   └── Layout/
│       ├── Header.tsx           # App title + minimal controls
│       └── Workspace.tsx        # Combines canvas, toolbar, prompt, timeline
├── stores/
│   ├── projectStore.ts          # Zustand store for multi-project state
│   └── editorStore.ts           # Zustand store for active editor state
├── services/
│   └── api.ts                   # HTTP client for backend calls
├── types/
│   └── index.ts                 # TypeScript interfaces
└── theme/
    └── index.css                # Six Corners theme variables + global styles
```

### Backend (Node.js + Express)

```
server/
├── index.ts                     # Express server entry point
├── routes/
│   ├── generate.ts              # POST /api/generate — text-to-image
│   └── edit.ts                  # POST /api/edit — image + annotations + prompt
├── services/
│   └── gemini.ts                # Gemini API client (Nano Banana)
├── middleware/
│   └── upload.ts                # Multer config for image uploads
└── config/
    └── cors.ts                  # CORS config + express.json limit (20MB)
```

### Data Flow

#### Text-to-Image Generation
```
User types prompt → POST /api/generate { prompt, config }
  → Backend calls Nano Banana API with prompt
  → Returns base64 image
  → Frontend displays on canvas, adds to version timeline
```

#### Image Editing with Annotations
```
User marks areas on canvas + attaches reference images + types prompt
  → Canvas exports annotated image as base64
  → POST /api/edit { annotatedImage, referenceImages[], prompt, config }
  → Backend sends all images + prompt to Nano Banana API
  → Returns edited base64 image
  → Frontend displays result, adds to version timeline
```

### State Shape

```typescript
interface Project {
  id: string;
  name: string;
  versions: Version[];
  currentVersionIndex: number;
  createdAt: string;
}

interface Version {
  id: string;
  imageData: string;          // base64 of the result image
  prompt: string;             // prompt used to generate/edit
  referenceImages: string[];  // base64 of reference images used
  thumbnail: string;          // small preview for timeline
  timestamp: string;
}

interface EditorState {
  activeTool: 'brush' | 'rectangle' | 'circle' | 'text' | 'eraser' | 'select';
  toolSettings: {
    brushSize: number;
    color: string;
    opacity: number;
    fontSize: number;
  };
  referenceImages: File[];    // converted to base64 in api.ts before sending
  isGenerating: boolean;      // when true, Generate button is disabled
}
```

### Key Interfaces

```typescript
// POST /api/generate
interface GenerateRequest {
  prompt: string;
  aspectRatio?: string;     // "1:1" | "16:9" | "4:3" | etc.
  imageSize?: string;       // "512" | "1K" | "2K" | "4K"
}

// POST /api/edit
interface EditRequest {
  annotatedImage: string;       // base64 — canvas with annotations flattened
  originalImage?: string;       // base64 — clean original (no annotations)
  referenceImages?: string[];   // base64[] — up to 14 reference images
  prompt: string;
  aspectRatio?: string;
  imageSize?: string;
}

// Response (same for both)
interface GenerateResponse {
  image: string;      // base64
  text?: string;      // optional AI commentary
}
```

## User Interaction Flow

### 1. App Launch
- Opens with one default tab ("Untitled Project")
- Empty canvas with a centered prompt: "Generate an image or drop one here to start editing"

### 2. Generate New Image
- User types a prompt in the bottom prompt bar
- Clicks Generate (or presses Enter)
- Loading spinner on canvas
- Result image appears on canvas
- Version 1 added to timeline filmstrip

### 3. Edit Image
- User selects a tool from the left toolbar
- Draws annotations on the canvas (brush strokes, rectangles, text labels)
- Optionally uploads/pastes reference images in the prompt bar area
- Types edit instructions (e.g., "Replace the marked area with a mountain landscape")
- Clicks Generate
- Result replaces canvas, new version added to timeline

### 4. Version Navigation
- Timeline filmstrip at the bottom shows all versions as thumbnails
- Click any thumbnail to jump back to that version
- Making a new edit from a past version shows a confirmation dialog: "This will replace X versions after this point. Continue?" — then overwrites
- Current version highlighted with steel blue border

### 5. Multi-Project Tabs
- "+" button creates a new tab/project
- Each tab has independent canvas, tools, history
- Tab dropdown menu ("..." button) to rename or close
- Tab metadata persists in localStorage; images persist in IndexedDB
- New tabs auto-named "Project 1", "Project 2", etc. (incrementing)

### 6. Reference Images
- Drag & drop images onto the reference panel
- Paste from clipboard (Ctrl+V)
- Click to upload from file system
- Preview thumbnails with "X" to remove
- Reference images are sent alongside the prompt to Nano Banana

## Theme — Six Corners Adaptation

### Colors
| Token | Value | Usage |
|-------|-------|-------|
| `--bg-primary` | `#030608` | App background |
| `--bg-canvas` | `#141414` | Canvas area background |
| `--bg-panel` | `#0a0a0a` | Sidebar, toolbar, prompt bar |
| `--bg-card` | `#343434` | Cards, dropdowns |
| `--accent` | `#327ba5` | Active tool, selected version, CTA buttons |
| `--accent-hover` | `#1f5573` | Button hover states |
| `--text-primary` | `#ffffff` | Primary text |
| `--text-secondary` | `rgba(255,255,255,0.75)` | Secondary text |
| `--text-muted` | `rgba(255,255,255,0.45)` | Placeholder, disabled text |
| `--border` | `rgba(255,255,255,0.08)` | Panel borders |
| `--border-active` | `rgba(50,123,165,0.4)` | Active element borders |

### Typography
- **Headings / App title:** Fraunces, 300 weight
- **UI elements / Body:** Hanken Grotesk, 400-600 weight
- **Tool labels:** Hanken Grotesk, 600 weight, uppercase, tracking-widest

### Component Styling
- **Toolbar:** Glassmorphism (`backdrop-blur-12`, `bg-[#030608]/95`)
- **Buttons:** `bg-accent` with `hover:bg-accent-hover`, uppercase tracking
- **Timeline thumbnails:** Rounded corners, `border-white/8`, selected = `border-accent`
- **Panels:** `border-white/8` borders, subtle transitions
- **Tab bar:** Similar to browser tabs, active tab = accent underline

## Error Handling

| Scenario | Behavior |
|----------|----------|
| API key missing/invalid | Toast notification: "Gemini API key not configured" |
| Nano Banana rate limit | Toast with retry countdown |
| Image too large to upload | Each image compressed client-side via canvas resize to max 4MB (JPEG quality 0.85). If still over, reduce to 0.7. |
| Annotations on empty canvas | Treated as text-to-image generation; annotations ignored, prompt sent as text-only |
| Network failure | Toast with retry button |
| Generation fails | Toast with error message, canvas unchanged |
| Double-click Generate | `isGenerating` flag disables button; duplicate requests blocked |
| Paste on prompt input focused | Paste goes to prompt text; paste on canvas/reference area = image paste |

## Testing Strategy

- **Unit tests:** Zustand stores (project CRUD, version navigation, tool switching)
- **Integration tests:** API routes (generate, edit) with mocked Gemini responses
- **Component tests:** Canvas tool switching, timeline navigation, tab management
- **E2E tests:** Full flow — generate image → annotate → edit → navigate versions

## Out of Scope (v1)

- User authentication / accounts
- Cloud storage (projects live in browser IndexedDB only)
- Collaborative editing
- Advanced tools (lasso, layers, blend modes, filters)
- Image export formats (just right-click save for now)
- Mobile/responsive layout (desktop-first)
- Keyboard shortcuts (add later)
- Gallery / image library view
- Undo/redo for individual annotations (only version-level history; "Clear annotations" button provided)
- Canvas resize/crop tools
- Drag-and-drop image to start editing (v1: use upload button or paste only)

## Open Questions

None — all critical decisions resolved.
