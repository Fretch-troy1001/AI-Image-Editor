# Plan: AI Image Editor

**Date:** 2026-03-26
**Spec:** docs/superpowers/specs/2026-03-26-ai-image-editor-design.md
**Goal:** Build a single-page web app for AI image generation and precision editing using Nano Banana (Gemini API), with canvas annotation tools, reference image support, version history, and tabbed multi-project workspace.

**Architecture:**
- Frontend: React 19 + Vite + TypeScript + Fabric.js (canvas) + Zustand (state) + idb (IndexedDB)
- Backend: Node.js + Express (API proxy for Gemini)
- Storage: IndexedDB for images/versions, localStorage for UI state
- Theme: Six Corners dark premium (Fraunces + Hanken Grotesk, steel blue accents)

**Tech Stack:** TypeScript, React 19, Vite, Fabric.js, Zustand, idb, Express, @google/genai

---

## File Map

### New Files — Frontend

| File | Purpose |
|------|---------|
| `src/types/index.ts` | All TypeScript interfaces (Project, Version, EditorState, API types) |
| `src/theme/index.css` | Six Corners CSS variables + global styles + font imports |
| `src/services/db.ts` | IndexedDB wrapper (idb) for projects and versions |
| `src/services/api.ts` | HTTP client for backend API calls |
| `src/stores/editorStore.ts` | Zustand store for active tool, settings, generating state |
| `src/stores/projectStore.ts` | Zustand store for projects, tabs, versions |
| `src/components/App.tsx` | Root component — assembles TabBar + Workspace |
| `src/components/Layout/Header.tsx` | App title bar |
| `src/components/Layout/Workspace.tsx` | Main layout — canvas + toolbar + prompt + timeline |
| `src/components/TabBar.tsx` | Project tabs with create/switch/close/rename |
| `src/components/Canvas/ImageCanvas.tsx` | Fabric.js canvas for image display + annotations |
| `src/components/Canvas/Toolbar.tsx` | Drawing tool buttons (brush, rect, circle, text, eraser, select) |
| `src/components/Canvas/ToolSettings.tsx` | Active tool options (size, color, opacity) |
| `src/components/PromptBar/PromptInput.tsx` | Text input for AI instructions |
| `src/components/PromptBar/ReferenceImages.tsx` | Upload/paste reference images |
| `src/components/PromptBar/GenerateButton.tsx` | Submit button with loading state |
| `src/components/Timeline/VersionTimeline.tsx` | Horizontal filmstrip of versions |
| `src/components/Timeline/VersionThumb.tsx` | Individual version thumbnail |
| `src/utils/imageUtils.ts` | Thumbnail generation + image compression helpers |
| `src/main.tsx` | Vite entry point |
| `index.html` | HTML shell (project root, Vite default) |

### New Files — Backend

| File | Purpose |
|------|---------|
| `server/index.ts` | Express entry point |
| `server/config/cors.ts` | CORS config + body size limits |
| `server/services/gemini.ts` | Gemini SDK client (Nano Banana) |
| `server/routes/generate.ts` | POST /api/generate — text-to-image |
| `server/routes/edit.ts` | POST /api/edit — image editing with annotations |
| `.env` | GEMINI_API_KEY at project root (dotenv default path) |

### New Files — Config

| File | Purpose |
|------|---------|
| `package.json` | Root package with frontend + backend scripts |
| `tsconfig.json` | TypeScript config for frontend |
| `tsconfig.server.json` | TypeScript config for backend |
| `vite.config.ts` | Vite config with proxy to backend |
| `.gitignore` | Standard ignores + .env |
| `.env` | GEMINI_API_KEY at project root (dotenv default path) |

### Test Files

| File | Purpose |
|------|---------|
| `src/stores/__tests__/editorStore.test.ts` | Editor store unit tests |
| `src/stores/__tests__/projectStore.test.ts` | Project store unit tests |
| `src/services/__tests__/db.test.ts` | IndexedDB service tests |
| `server/__tests__/generate.test.ts` | Generate route integration tests |
| `server/__tests__/edit.test.ts` | Edit route integration tests |

---

## Tasks

### Phase 1: Project Scaffolding

#### Task 1.1 — Initialize Vite + React + TypeScript project

**Files:** `package.json`, `tsconfig.json`, `vite.config.ts`, `src/main.tsx`, `index.html`, `.gitignore`

**Steps:**
1. Run `npm create vite@latest . -- --template react-ts` in the project root
2. Install dependencies:
   ```bash
   npm install fabric zustand idb react-hot-toast
   npm install -D @types/node vitest @testing-library/react @testing-library/jest-dom jsdom
   ```
3. Update `vite.config.ts` to proxy `/api` to `http://localhost:3001`:
   ```typescript
   import { defineConfig } from 'vite';
   import react from '@vitejs/plugin-react';

   export default defineConfig({
     plugins: [react()],
     server: {
       port: 5173,
       proxy: {
         '/api': 'http://localhost:3001'
       }
     }
   });
   ```
4. Add to `.gitignore`:
   ```
   node_modules/
   dist/
   server/dist/
   .env
   *.local
   ```
5. Add vitest config to `vite.config.ts`:
   ```typescript
   /// <reference types="vitest" />
   import { defineConfig } from 'vite';
   import react from '@vitejs/plugin-react';

   export default defineConfig({
     plugins: [react()],
     server: {
       port: 5173,
       proxy: {
         '/api': 'http://localhost:3001'
       }
     },
     test: {
       globals: true,
       environment: 'jsdom',
       setupFiles: './src/test-setup.ts'
     }
   });
   ```
6. Create `src/test-setup.ts`:
   ```typescript
   import '@testing-library/jest-dom';
   ```

**Verification:** `npm run dev` starts without errors; `npx vitest --run` exits with 0 tests.

---

#### Task 1.2 — Initialize Express backend

**Files:** `server/index.ts`, `server/config/cors.ts`, `server/.env`, `tsconfig.server.json`, `package.json`

**Steps:**
1. Install backend dependencies:
   ```bash
   npm install express cors dotenv @google/genai
   npm install -D @types/express @types/cors tsx
   ```
2. Create `tsconfig.server.json`:
   ```json
   {
     "compilerOptions": {
       "target": "ES2022",
       "module": "ES2022",
       "moduleResolution": "bundler",
       "esModuleInterop": true,
       "outDir": "server/dist",
       "rootDir": "server",
       "strict": true,
       "skipLibCheck": true
     },
     "include": ["server/**/*.ts"]
   }
   ```
3. Create `server/config/cors.ts`:
   ```typescript
   import cors from 'cors';
   import express from 'express';

   export const corsMiddleware = cors({
     origin: 'http://localhost:5173',
     methods: ['GET', 'POST'],
   });

   export const jsonMiddleware = express.json({ limit: '20mb' });
   ```
4. Create `.env` at project root:
   ```
   GEMINI_API_KEY=your_key_here
   ```
5. Create `server/index.ts`:
   ```typescript
   import 'dotenv/config';
   import express from 'express';
   import { corsMiddleware, jsonMiddleware } from './config/cors.js';

   const app = express();
   const PORT = process.env.PORT || 3001;

   app.use(corsMiddleware);
   app.use(jsonMiddleware);

   app.get('/api/health', (_req, res) => {
     res.json({ status: 'ok' });
   });

   app.listen(PORT, () => {
     console.log(`Server running on http://localhost:${PORT}`);
   });
   ```
6. Add scripts to `package.json`:
   ```json
   {
     "scripts": {
       "dev": "vite",
       "dev:server": "tsx watch server/index.ts",
       "dev:all": "concurrently \"npm run dev\" \"npm run dev:server\"",
       "build": "tsc -b && vite build",
       "test": "vitest --run",
       "test:watch": "vitest"
     }
   }
   ```
7. Install concurrently: `npm install -D concurrently`

**Verification:** `npx tsx server/index.ts` starts, `curl http://localhost:3001/api/health` returns `{"status":"ok"}`.

---

### Phase 2: Types & Theme

#### Task 2.1 — Define TypeScript interfaces

**Files:** `src/types/index.ts`

**TDD:**

1. Write test `src/types/__tests__/types.test.ts`:
   ```typescript
   import { describe, it, expect } from 'vitest';
   import type { Project, Version, EditorState, GenerateRequest, EditRequest, GenerateResponse } from '../index';

   describe('Type definitions', () => {
     it('Project has required fields', () => {
       const project: Project = {
         id: 'p1',
         name: 'Test',
         versions: [],
         currentVersionIndex: -1,
         createdAt: '2026-03-26T00:00:00Z',
       };
       expect(project.id).toBe('p1');
     });

     it('Version has required fields', () => {
       const version: Version = {
         id: 'v1',
         imageData: 'base64...',
         prompt: 'test prompt',
         referenceImages: [],
         thumbnail: 'thumb...',
         timestamp: '2026-03-26T00:00:00Z',
       };
       expect(version.id).toBe('v1');
     });

     it('EditorState has required fields', () => {
       const state: EditorState = {
         activeTool: 'brush',
         toolSettings: { brushSize: 5, color: '#ff0000', opacity: 1, fontSize: 16 },
         referenceImages: [],
         isGenerating: false,
       };
       expect(state.activeTool).toBe('brush');
     });
   });
   ```

2. Run `npm test` — verify failure (module not found).

3. Implement `src/types/index.ts`:
   ```typescript
   export interface Project {
     id: string;
     name: string;
     versions: Version[];
     currentVersionIndex: number;
     createdAt: string;
   }

   export interface Version {
     id: string;
     imageData: string;
     prompt: string;
     referenceImages: string[];
     thumbnail: string;
     timestamp: string;
   }

   export type ToolType = 'brush' | 'rectangle' | 'circle' | 'text' | 'eraser' | 'select';

   export interface ToolSettings {
     brushSize: number;
     color: string;
     opacity: number;
     fontSize: number;
   }

   export interface EditorState {
     activeTool: ToolType;
     toolSettings: ToolSettings;
     referenceImages: File[];
     isGenerating: boolean;
   }

   export interface GenerateRequest {
     prompt: string;
     aspectRatio?: string;
     imageSize?: string;
   }

   export interface EditRequest {
     annotatedImage: string;
     originalImage?: string;
     referenceImages?: string[];
     prompt: string;
     aspectRatio?: string;
     imageSize?: string;
   }

   export interface GenerateResponse {
     image: string;
     text?: string;
   }
   ```

4. Run `npm test` — verify pass.

---

#### Task 2.2 — Create Six Corners theme

**Files:** `src/theme/index.css`, `index.html`

**Steps:**
1. Create `src/theme/index.css`:
   ```css
   @import url('https://fonts.googleapis.com/css2?family=Fraunces:ital,wght@0,300;0,400;0,500;0,700;1,300&family=Hanken+Grotesk:wght@300;400;500;600;700&display=swap');

   :root {
     /* Six Corners Color Palette */
     --bg-primary: #030608;
     --bg-canvas: #141414;
     --bg-panel: #0a0a0a;
     --bg-card: #343434;
     --accent: #327ba5;
     --accent-hover: #1f5573;
     --text-primary: #ffffff;
     --text-secondary: rgba(255, 255, 255, 0.75);
     --text-muted: rgba(255, 255, 255, 0.45);
     --border: rgba(255, 255, 255, 0.08);
     --border-active: rgba(50, 123, 165, 0.4);

     /* Typography */
     --font-heading: 'Fraunces', Georgia, serif;
     --font-body: 'Hanken Grotesk', Arial, sans-serif;

     /* Spacing */
     --radius-sm: 4px;
     --radius-md: 8px;
     --radius-lg: 12px;
   }

   * {
     margin: 0;
     padding: 0;
     box-sizing: border-box;
   }

   body {
     font-family: var(--font-body);
     background: var(--bg-primary);
     color: var(--text-primary);
     -webkit-font-smoothing: antialiased;
     overflow: hidden;
     height: 100vh;
   }

   #root {
     height: 100vh;
     display: flex;
     flex-direction: column;
   }

   /* Glassmorphism panel */
   .glass-panel {
     background: rgba(3, 6, 8, 0.95);
     backdrop-filter: blur(12px);
     border: 1px solid var(--border);
   }

   /* Button base */
   .btn-primary {
     background: var(--accent);
     color: var(--text-primary);
     border: none;
     padding: 8px 20px;
     font-family: var(--font-body);
     font-weight: 600;
     font-size: 12px;
     letter-spacing: 0.1em;
     text-transform: uppercase;
     border-radius: var(--radius-sm);
     cursor: pointer;
     transition: background 0.2s;
   }

   .btn-primary:hover {
     background: var(--accent-hover);
   }

   .btn-primary:disabled {
     opacity: 0.5;
     cursor: not-allowed;
   }

   /* Icon button */
   .btn-icon {
     background: transparent;
     border: 1px solid transparent;
     color: var(--text-secondary);
     padding: 8px;
     border-radius: var(--radius-sm);
     cursor: pointer;
     transition: all 0.2s;
     display: flex;
     align-items: center;
     justify-content: center;
   }

   .btn-icon:hover {
     background: rgba(255, 255, 255, 0.05);
     color: var(--text-primary);
   }

   .btn-icon.active {
     background: var(--accent);
     color: var(--text-primary);
     border-color: var(--border-active);
   }

   /* Scrollbar */
   ::-webkit-scrollbar {
     width: 6px;
     height: 6px;
   }

   ::-webkit-scrollbar-track {
     background: transparent;
   }

   ::-webkit-scrollbar-thumb {
     background: rgba(255, 255, 255, 0.15);
     border-radius: 3px;
   }

   ::-webkit-scrollbar-thumb:hover {
     background: rgba(255, 255, 255, 0.25);
   }

   /* Toast overrides */
   .toast-custom {
     background: var(--bg-card) !important;
     color: var(--text-primary) !important;
     border: 1px solid var(--border) !important;
   }
   ```

2. Import in `src/main.tsx`:
   ```typescript
   import './theme/index.css';
   ```

**Verification:** `npm run dev` — app loads with dark background and correct fonts.

---

### Phase 3: Storage & Services

#### Task 3.1 — IndexedDB storage service

**Files:** `src/services/db.ts`, `src/services/__tests__/db.test.ts`

**TDD:**

1. Write test `src/services/__tests__/db.test.ts`:
   ```typescript
   import { describe, it, expect, beforeEach } from 'vitest';
   import { dbService } from '../db';

   // Use fake-indexeddb for testing
   import 'fake-indexeddb/auto';

   describe('dbService', () => {
     beforeEach(async () => {
       const db = await dbService.getDb();
       const tx = db.transaction(['projects', 'versions'], 'readwrite');
       await tx.objectStore('projects').clear();
       await tx.objectStore('versions').clear();
       await tx.done;
     });

     it('saves and retrieves a project', async () => {
       const project = {
         id: 'p1', name: 'Test', versions: [],
         currentVersionIndex: -1, createdAt: '2026-03-26',
       };
       await dbService.saveProject(project);
       const result = await dbService.getProject('p1');
       expect(result).toEqual(project);
     });

     it('lists all projects', async () => {
       await dbService.saveProject({ id: 'p1', name: 'A', versions: [], currentVersionIndex: -1, createdAt: '2026-03-26' });
       await dbService.saveProject({ id: 'p2', name: 'B', versions: [], currentVersionIndex: -1, createdAt: '2026-03-26' });
       const all = await dbService.getAllProjects();
       expect(all).toHaveLength(2);
     });

     it('deletes a project', async () => {
       await dbService.saveProject({ id: 'p1', name: 'A', versions: [], currentVersionIndex: -1, createdAt: '2026-03-26' });
       await dbService.deleteProject('p1');
       const result = await dbService.getProject('p1');
       expect(result).toBeUndefined();
     });

     it('saves and retrieves a version', async () => {
       const version = {
         id: 'v1', imageData: 'base64data', prompt: 'test',
         referenceImages: [], thumbnail: 'thumb', timestamp: '2026-03-26',
       };
       await dbService.saveVersion(version);
       const result = await dbService.getVersion('v1');
       expect(result).toEqual(version);
     });

     it('deletes versions by IDs', async () => {
       await dbService.saveVersion({ id: 'v1', imageData: '', prompt: '', referenceImages: [], thumbnail: '', timestamp: '' });
       await dbService.saveVersion({ id: 'v2', imageData: '', prompt: '', referenceImages: [], thumbnail: '', timestamp: '' });
       await dbService.deleteVersions(['v1', 'v2']);
       expect(await dbService.getVersion('v1')).toBeUndefined();
       expect(await dbService.getVersion('v2')).toBeUndefined();
     });
   });
   ```

2. Install fake-indexeddb: `npm install -D fake-indexeddb`

3. Run `npm test` — verify failure.

4. Implement `src/services/db.ts`:
   ```typescript
   import { openDB, type IDBPDatabase } from 'idb';
   import type { Project, Version } from '../types';

   const DB_NAME = 'ai-image-editor';
   const DB_VERSION = 1;

   class DbService {
     private dbPromise: Promise<IDBPDatabase> | null = null;

     async getDb(): Promise<IDBPDatabase> {
       if (!this.dbPromise) {
         this.dbPromise = openDB(DB_NAME, DB_VERSION, {
           upgrade(db) {
             if (!db.objectStoreNames.contains('projects')) {
               db.createObjectStore('projects', { keyPath: 'id' });
             }
             if (!db.objectStoreNames.contains('versions')) {
               db.createObjectStore('versions', { keyPath: 'id' });
             }
           },
         });
       }
       return this.dbPromise;
     }

     async saveProject(project: Project): Promise<void> {
       const db = await this.getDb();
       await db.put('projects', project);
     }

     async getProject(id: string): Promise<Project | undefined> {
       const db = await this.getDb();
       return db.get('projects', id);
     }

     async getAllProjects(): Promise<Project[]> {
       const db = await this.getDb();
       return db.getAll('projects');
     }

     async deleteProject(id: string): Promise<void> {
       const db = await this.getDb();
       await db.delete('projects', id);
     }

     async saveVersion(version: Version): Promise<void> {
       const db = await this.getDb();
       await db.put('versions', version);
     }

     async getVersion(id: string): Promise<Version | undefined> {
       const db = await this.getDb();
       return db.get('versions', id);
     }

     async deleteVersions(ids: string[]): Promise<void> {
       const db = await this.getDb();
       const tx = db.transaction('versions', 'readwrite');
       await Promise.all(ids.map(id => tx.store.delete(id)));
       await tx.done;
     }
   }

   export const dbService = new DbService();
   ```

5. Run `npm test` — verify pass.

---

#### Task 3.2 — API client service

**Files:** `src/services/api.ts`

**TDD:**

1. Write test `src/services/__tests__/api.test.ts`:
   ```typescript
   import { describe, it, expect, vi, beforeEach } from 'vitest';
   import { apiService } from '../api';

   describe('apiService', () => {
     beforeEach(() => {
       vi.restoreAllMocks();
     });

     it('generate sends correct request', async () => {
       const mockResponse = { image: 'base64img', text: 'A cat' };
       global.fetch = vi.fn().mockResolvedValue({
         ok: true,
         json: () => Promise.resolve(mockResponse),
       });

       const result = await apiService.generate({ prompt: 'A cat', aspectRatio: '1:1' });
       expect(fetch).toHaveBeenCalledWith('/api/generate', {
         method: 'POST',
         headers: { 'Content-Type': 'application/json' },
         body: JSON.stringify({ prompt: 'A cat', aspectRatio: '1:1' }),
       });
       expect(result).toEqual(mockResponse);
     });

     it('edit sends correct request with images', async () => {
       const mockResponse = { image: 'edited_base64' };
       global.fetch = vi.fn().mockResolvedValue({
         ok: true,
         json: () => Promise.resolve(mockResponse),
       });

       const result = await apiService.edit({
         annotatedImage: 'annotated_b64',
         originalImage: 'original_b64',
         referenceImages: ['ref1_b64'],
         prompt: 'Change background',
       });
       expect(fetch).toHaveBeenCalledWith('/api/edit', expect.objectContaining({
         method: 'POST',
       }));
       expect(result).toEqual(mockResponse);
     });

     it('throws on non-ok response', async () => {
       global.fetch = vi.fn().mockResolvedValue({
         ok: false,
         status: 500,
         json: () => Promise.resolve({ error: 'Server error' }),
       });

       await expect(apiService.generate({ prompt: 'test' }))
         .rejects.toThrow('Server error');
     });
   });
   ```

2. Run `npm test` — verify failure.

3. Implement `src/services/api.ts`:
   ```typescript
   import type { GenerateRequest, EditRequest, GenerateResponse } from '../types';

   class ApiService {
     async generate(request: GenerateRequest): Promise<GenerateResponse> {
       const res = await fetch('/api/generate', {
         method: 'POST',
         headers: { 'Content-Type': 'application/json' },
         body: JSON.stringify(request),
       });

       if (!res.ok) {
         const err = await res.json();
         throw new Error(err.error || `Request failed: ${res.status}`);
       }

       return res.json();
     }

     async edit(request: EditRequest): Promise<GenerateResponse> {
       const res = await fetch('/api/edit', {
         method: 'POST',
         headers: { 'Content-Type': 'application/json' },
         body: JSON.stringify(request),
       });

       if (!res.ok) {
         const err = await res.json();
         throw new Error(err.error || `Request failed: ${res.status}`);
       }

       return res.json();
     }
   }

   export const apiService = new ApiService();
   ```

4. Run `npm test` — verify pass.

---

### Phase 4: Backend Routes

#### Task 4.1 — Gemini service (Nano Banana client)

**Files:** `server/services/gemini.ts`

**TDD:**

1. Write test `server/__tests__/gemini.test.ts`:
   ```typescript
   import { describe, it, expect, vi, beforeEach } from 'vitest';

   // Mock @google/genai before import
   vi.mock('@google/genai', () => ({
     GoogleGenAI: vi.fn().mockImplementation(() => ({
       models: {
         generateContent: vi.fn().mockResolvedValue({
           candidates: [{
             content: {
               parts: [
                 { text: 'Generated image description' },
                 { inlineData: { mimeType: 'image/png', data: 'fake_base64' } },
               ]
             }
           }]
         })
       }
     }))
   }));

   import { geminiService } from '../services/gemini';

   describe('geminiService', () => {
     it('generateImage returns image and text', async () => {
       const result = await geminiService.generateImage('A sunset', { aspectRatio: '16:9' });
       expect(result.image).toBe('fake_base64');
       expect(result.text).toBe('Generated image description');
     });

     it('editImage sends annotated + original + references', async () => {
       const result = await geminiService.editImage({
         annotatedImage: 'annotated_b64',
         originalImage: 'original_b64',
         referenceImages: ['ref1'],
         prompt: 'Change the sky',
       });
       expect(result.image).toBe('fake_base64');
     });
   });
   ```

2. Run test — verify failure.

3. Implement `server/services/gemini.ts`:
   ```typescript
   import { GoogleGenAI } from '@google/genai';

   const MODEL = 'gemini-3.1-flash-image-preview';

   interface ImageConfig {
     aspectRatio?: string;
     imageSize?: string;
   }

   interface EditParams {
     annotatedImage: string;
     originalImage?: string;
     referenceImages?: string[];
     prompt: string;
     aspectRatio?: string;
     imageSize?: string;
   }

   interface GeminiResult {
     image: string;
     text?: string;
   }

   class GeminiService {
     private ai: InstanceType<typeof GoogleGenAI>;

     constructor() {
       this.ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });
     }

     async generateImage(prompt: string, config?: ImageConfig): Promise<GeminiResult> {
       const response = await this.ai.models.generateContent({
         model: MODEL,
         contents: prompt,
         config: {
           responseModalities: ['TEXT', 'IMAGE'],
           ...(config?.aspectRatio || config?.imageSize ? {
             imageConfig: {
               ...(config.aspectRatio && { aspectRatio: config.aspectRatio }),
               ...(config.imageSize && { imageSize: config.imageSize }),
             }
           } : {}),
         },
       });

       return this.parseResponse(response);
     }

     async editImage(params: EditParams): Promise<GeminiResult> {
       const contents: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];

       // Instruction prompt with annotation guidance
       contents.push({
         text: `${params.prompt}\n\nThe first image shows annotations marking what to change. The second image is the clean original. Only modify the marked areas as instructed.`,
       });

       // Annotated image
       contents.push({
         inlineData: { mimeType: 'image/png', data: params.annotatedImage },
       });

       // Original clean image
       if (params.originalImage) {
         contents.push({
           inlineData: { mimeType: 'image/png', data: params.originalImage },
         });
       }

       // Reference images
       if (params.referenceImages) {
         for (const ref of params.referenceImages) {
           contents.push({
             inlineData: { mimeType: 'image/png', data: ref },
           });
         }
       }

       const response = await this.ai.models.generateContent({
         model: MODEL,
         contents,
         config: {
           responseModalities: ['TEXT', 'IMAGE'],
           ...(params.aspectRatio || params.imageSize ? {
             imageConfig: {
               ...(params.aspectRatio && { aspectRatio: params.aspectRatio }),
               ...(params.imageSize && { imageSize: params.imageSize }),
             }
           } : {}),
         },
       });

       return this.parseResponse(response);
     }

     private parseResponse(response: any): GeminiResult {
       const parts = response.candidates?.[0]?.content?.parts || [];
       let image = '';
       let text = '';

       for (const part of parts) {
         if (part.text) text = part.text;
         if (part.inlineData) image = part.inlineData.data;
       }

       if (!image) {
         throw new Error('No image returned from Nano Banana');
       }

       return { image, text: text || undefined };
     }
   }

   export const geminiService = new GeminiService();
   ```

4. Run test — verify pass.

---

#### Task 4.2 — Generate route (text-to-image)

**Files:** `server/routes/generate.ts`

**TDD:**

1. Write test `server/__tests__/generate.test.ts`:
   ```typescript
   import { describe, it, expect, vi, beforeEach } from 'vitest';
   import express from 'express';
   import request from 'supertest';
   import { generateRouter } from '../routes/generate';

   vi.mock('../services/gemini', () => ({
     geminiService: {
       generateImage: vi.fn().mockResolvedValue({
         image: 'generated_base64',
         text: 'A beautiful sunset',
       }),
     },
   }));

   const app = express();
   app.use(express.json());
   app.use('/api', generateRouter);

   describe('POST /api/generate', () => {
     it('returns generated image', async () => {
       const res = await request(app)
         .post('/api/generate')
         .send({ prompt: 'A sunset over the ocean' });

       expect(res.status).toBe(200);
       expect(res.body.image).toBe('generated_base64');
     });

     it('rejects missing prompt', async () => {
       const res = await request(app)
         .post('/api/generate')
         .send({});

       expect(res.status).toBe(400);
       expect(res.body.error).toContain('prompt');
     });
   });
   ```

2. Install supertest: `npm install -D supertest @types/supertest`

3. Run test — verify failure.

4. Implement `server/routes/generate.ts`:
   ```typescript
   import { Router } from 'express';
   import { geminiService } from '../services/gemini.js';

   export const generateRouter = Router();

   generateRouter.post('/generate', async (req, res) => {
     try {
       const { prompt, aspectRatio, imageSize } = req.body;

       if (!prompt || typeof prompt !== 'string') {
         return res.status(400).json({ error: 'prompt is required' });
       }

       const result = await geminiService.generateImage(prompt, { aspectRatio, imageSize });
       res.json(result);
     } catch (error: any) {
       console.error('Generate error:', error.message);
       res.status(500).json({ error: error.message || 'Generation failed' });
     }
   });
   ```

5. Run test — verify pass.

---

#### Task 4.3 — Edit route (image editing with annotations)

**Files:** `server/routes/edit.ts`

**TDD:**

1. Write test `server/__tests__/edit.test.ts`:
   ```typescript
   import { describe, it, expect, vi } from 'vitest';
   import express from 'express';
   import request from 'supertest';
   import { editRouter } from '../routes/edit';

   vi.mock('../services/gemini', () => ({
     geminiService: {
       editImage: vi.fn().mockResolvedValue({
         image: 'edited_base64',
         text: 'Edited successfully',
       }),
     },
   }));

   const app = express();
   app.use(express.json({ limit: '20mb' }));
   app.use('/api', editRouter);

   describe('POST /api/edit', () => {
     it('returns edited image', async () => {
       const res = await request(app)
         .post('/api/edit')
         .send({
           annotatedImage: 'annotated_b64',
           originalImage: 'original_b64',
           prompt: 'Make the sky blue',
         });

       expect(res.status).toBe(200);
       expect(res.body.image).toBe('edited_base64');
     });

     it('rejects missing prompt', async () => {
       const res = await request(app)
         .post('/api/edit')
         .send({ annotatedImage: 'b64' });

       expect(res.status).toBe(400);
     });

     it('rejects missing annotatedImage', async () => {
       const res = await request(app)
         .post('/api/edit')
         .send({ prompt: 'change it' });

       expect(res.status).toBe(400);
     });
   });
   ```

2. Run test — verify failure.

3. Implement `server/routes/edit.ts`:
   ```typescript
   import { Router } from 'express';
   import { geminiService } from '../services/gemini.js';

   export const editRouter = Router();

   editRouter.post('/edit', async (req, res) => {
     try {
       const { annotatedImage, originalImage, referenceImages, prompt, aspectRatio, imageSize } = req.body;

       if (!prompt || typeof prompt !== 'string') {
         return res.status(400).json({ error: 'prompt is required' });
       }
       if (!annotatedImage || typeof annotatedImage !== 'string') {
         return res.status(400).json({ error: 'annotatedImage is required' });
       }

       const result = await geminiService.editImage({
         annotatedImage,
         originalImage,
         referenceImages,
         prompt,
         aspectRatio,
         imageSize,
       });

       res.json(result);
     } catch (error: any) {
       console.error('Edit error:', error.message);
       res.status(500).json({ error: error.message || 'Edit failed' });
     }
   });
   ```

4. Run test — verify pass.

5. Wire routes in `server/index.ts`:
   ```typescript
   import { generateRouter } from './routes/generate.js';
   import { editRouter } from './routes/edit.js';

   // After middleware
   app.use('/api', generateRouter);
   app.use('/api', editRouter);
   ```

---

### Phase 5: Zustand Stores

#### Task 5.1 — Editor store

**Files:** `src/stores/editorStore.ts`, `src/stores/__tests__/editorStore.test.ts`

**TDD:**

1. Write test:
   ```typescript
   import { describe, it, expect, beforeEach } from 'vitest';
   import { useEditorStore } from '../editorStore';

   describe('editorStore', () => {
     beforeEach(() => {
       useEditorStore.setState({
         activeTool: 'brush',
         toolSettings: { brushSize: 5, color: '#ff0000', opacity: 1, fontSize: 16 },
         referenceImages: [],
         isGenerating: false,
       });
     });

     it('sets active tool', () => {
       useEditorStore.getState().setActiveTool('rectangle');
       expect(useEditorStore.getState().activeTool).toBe('rectangle');
     });

     it('updates tool settings', () => {
       useEditorStore.getState().updateToolSettings({ brushSize: 10 });
       expect(useEditorStore.getState().toolSettings.brushSize).toBe(10);
       expect(useEditorStore.getState().toolSettings.color).toBe('#ff0000'); // unchanged
     });

     it('adds and removes reference images', () => {
       const file = new File(['test'], 'test.png', { type: 'image/png' });
       useEditorStore.getState().addReferenceImage(file);
       expect(useEditorStore.getState().referenceImages).toHaveLength(1);

       useEditorStore.getState().removeReferenceImage(0);
       expect(useEditorStore.getState().referenceImages).toHaveLength(0);
     });

     it('sets generating state', () => {
       useEditorStore.getState().setIsGenerating(true);
       expect(useEditorStore.getState().isGenerating).toBe(true);
     });

     it('clears reference images', () => {
       const file = new File(['test'], 'test.png', { type: 'image/png' });
       useEditorStore.getState().addReferenceImage(file);
       useEditorStore.getState().clearReferenceImages();
       expect(useEditorStore.getState().referenceImages).toHaveLength(0);
     });
   });
   ```

2. Run test — verify failure.

3. Implement `src/stores/editorStore.ts`:
   ```typescript
   import { create } from 'zustand';
   import type { ToolType, ToolSettings } from '../types';

   interface EditorStore {
     activeTool: ToolType;
     toolSettings: ToolSettings;
     referenceImages: File[];
     isGenerating: boolean;
     setActiveTool: (tool: ToolType) => void;
     updateToolSettings: (settings: Partial<ToolSettings>) => void;
     addReferenceImage: (file: File) => void;
     removeReferenceImage: (index: number) => void;
     clearReferenceImages: () => void;
     setIsGenerating: (generating: boolean) => void;
   }

   export const useEditorStore = create<EditorStore>((set) => ({
     activeTool: 'brush',
     toolSettings: {
       brushSize: 5,
       color: '#ff0000',
       opacity: 1,
       fontSize: 16,
     },
     referenceImages: [],
     isGenerating: false,
     setActiveTool: (tool) => set({ activeTool: tool }),
     updateToolSettings: (settings) =>
       set((state) => ({ toolSettings: { ...state.toolSettings, ...settings } })),
     addReferenceImage: (file) =>
       set((state) => ({ referenceImages: [...state.referenceImages, file] })),
     removeReferenceImage: (index) =>
       set((state) => ({
         referenceImages: state.referenceImages.filter((_, i) => i !== index),
       })),
     clearReferenceImages: () => set({ referenceImages: [] }),
     setIsGenerating: (generating) => set({ isGenerating: generating }),
   }));
   ```

4. Run test — verify pass.

---

#### Task 5.2 — Project store

**Files:** `src/stores/projectStore.ts`, `src/stores/__tests__/projectStore.test.ts`

**TDD:**

1. Write test:
   ```typescript
   import { describe, it, expect, beforeEach, vi } from 'vitest';
   import { useProjectStore } from '../projectStore';

   // Mock db service
   vi.mock('../../services/db', () => ({
     dbService: {
       saveProject: vi.fn(),
       getAllProjects: vi.fn().mockResolvedValue([]),
       deleteProject: vi.fn(),
       saveVersion: vi.fn(),
       deleteVersions: vi.fn(),
     },
   }));

   describe('projectStore', () => {
     beforeEach(() => {
       useProjectStore.setState({
         projects: [],
         activeProjectId: null,
       });
     });

     it('creates a new project', () => {
       useProjectStore.getState().createProject();
       const { projects, activeProjectId } = useProjectStore.getState();
       expect(projects).toHaveLength(1);
       expect(projects[0].name).toBe('Project 1');
       expect(activeProjectId).toBe(projects[0].id);
     });

     it('increments project names', () => {
       useProjectStore.getState().createProject();
       useProjectStore.getState().createProject();
       const { projects } = useProjectStore.getState();
       expect(projects[0].name).toBe('Project 1');
       expect(projects[1].name).toBe('Project 2');
     });

     it('switches active project', () => {
       useProjectStore.getState().createProject();
       useProjectStore.getState().createProject();
       const { projects } = useProjectStore.getState();
       useProjectStore.getState().setActiveProject(projects[0].id);
       expect(useProjectStore.getState().activeProjectId).toBe(projects[0].id);
     });

     it('renames a project', () => {
       useProjectStore.getState().createProject();
       const { projects } = useProjectStore.getState();
       useProjectStore.getState().renameProject(projects[0].id, 'My Image');
       expect(useProjectStore.getState().projects[0].name).toBe('My Image');
     });

     it('closes a project', () => {
       useProjectStore.getState().createProject();
       useProjectStore.getState().createProject();
       const id = useProjectStore.getState().projects[0].id;
       useProjectStore.getState().closeProject(id);
       expect(useProjectStore.getState().projects).toHaveLength(1);
     });

     it('adds a version to active project', () => {
       useProjectStore.getState().createProject();
       useProjectStore.getState().addVersion({
         imageData: 'base64',
         prompt: 'A sunset',
         referenceImages: [],
       });
       const project = useProjectStore.getState().getActiveProject();
       expect(project?.versions).toHaveLength(1);
       expect(project?.currentVersionIndex).toBe(0);
     });

     it('navigates to a version', () => {
       useProjectStore.getState().createProject();
       useProjectStore.getState().addVersion({ imageData: 'v1', prompt: 'p1', referenceImages: [] });
       useProjectStore.getState().addVersion({ imageData: 'v2', prompt: 'p2', referenceImages: [] });
       useProjectStore.getState().goToVersion(0);
       const project = useProjectStore.getState().getActiveProject();
       expect(project?.currentVersionIndex).toBe(0);
     });

     it('overwrites versions after current when adding from past', () => {
       useProjectStore.getState().createProject();
       useProjectStore.getState().addVersion({ imageData: 'v1', prompt: 'p1', referenceImages: [] });
       useProjectStore.getState().addVersion({ imageData: 'v2', prompt: 'p2', referenceImages: [] });
       useProjectStore.getState().addVersion({ imageData: 'v3', prompt: 'p3', referenceImages: [] });
       useProjectStore.getState().goToVersion(0); // go back to v1
       useProjectStore.getState().addVersion({ imageData: 'v4', prompt: 'p4', referenceImages: [] });
       const project = useProjectStore.getState().getActiveProject();
       expect(project?.versions).toHaveLength(2); // v1 + v4
       expect(project?.currentVersionIndex).toBe(1);
     });
   });
   ```

2. Run test — verify failure.

3. Implement `src/stores/projectStore.ts`:
   ```typescript
   import { create } from 'zustand';
   import type { Project, Version } from '../types';
   import { dbService } from '../services/db';

   interface AddVersionParams {
     imageData: string;
     prompt: string;
     referenceImages: string[];
   }

   interface ProjectStore {
     projects: Project[];
     activeProjectId: string | null;
     createProject: () => void;
     setActiveProject: (id: string) => void;
     renameProject: (id: string, name: string) => void;
     closeProject: (id: string) => void;
     addVersion: (params: AddVersionParams) => void;
     goToVersion: (index: number) => void;
     getActiveProject: () => Project | undefined;
     loadProjects: () => Promise<void>;
   }

   function generateThumbnail(imageData: string): Promise<string> {
     return new Promise((resolve) => {
       const img = new Image();
       img.onload = () => {
         const canvas = document.createElement('canvas');
         canvas.width = 160;
         canvas.height = 120;
         const ctx = canvas.getContext('2d')!;
         ctx.drawImage(img, 0, 0, 160, 120);
         resolve(canvas.toDataURL('image/jpeg', 0.6).split(',')[1]);
       };
       img.onerror = () => resolve('');
       img.src = `data:image/png;base64,${imageData}`;
     });
   }

   const MAX_VERSIONS_PER_PROJECT = 50;

   let projectCounter = 0;

   export const useProjectStore = create<ProjectStore>((set, get) => ({
     projects: [],
     activeProjectId: null,

     createProject: () => {
       projectCounter++;
       const project: Project = {
         id: crypto.randomUUID(),
         name: `Project ${projectCounter}`,
         versions: [],
         currentVersionIndex: -1,
         createdAt: new Date().toISOString(),
       };
       set((state) => ({
         projects: [...state.projects, project],
         activeProjectId: project.id,
       }));
       dbService.saveProject(project);
     },

     setActiveProject: (id) => set({ activeProjectId: id }),

     renameProject: (id, name) => {
       set((state) => ({
         projects: state.projects.map((p) =>
           p.id === id ? { ...p, name } : p
         ),
       }));
       // Persist rename
       const project = get().projects.find((p) => p.id === id);
       if (project) dbService.saveProject(project);
     },

     closeProject: (id) => {
       const project = get().projects.find((p) => p.id === id);
       set((state) => {
         const remaining = state.projects.filter((p) => p.id !== id);
         const newActiveId =
           state.activeProjectId === id
             ? remaining[remaining.length - 1]?.id || null
             : state.activeProjectId;
         return { projects: remaining, activeProjectId: newActiveId };
       });
       // Delete project and its orphaned versions
       dbService.deleteProject(id);
       if (project?.versions.length) {
         dbService.deleteVersions(project.versions.map((v) => v.id));
       }
     },

     addVersion: async (params) => {
       const { activeProjectId, projects } = get();
       if (!activeProjectId) return;

       const project = projects.find((p) => p.id === activeProjectId);
       if (!project) return;

       const thumbnail = await generateThumbnail(params.imageData);

       const version: Version = {
         id: crypto.randomUUID(),
         imageData: params.imageData,
         prompt: params.prompt,
         referenceImages: params.referenceImages,
         thumbnail,
         timestamp: new Date().toISOString(),
       };

       // If navigated to a past version, truncate everything after
       const truncatedVersions = project.versions.slice(0, project.currentVersionIndex + 1);
       const removedVersions = project.versions.slice(project.currentVersionIndex + 1);

       let newVersions = [...truncatedVersions, version];

       // Enforce version cap — prune oldest if over limit
       const prunedVersions: Version[] = [];
       while (newVersions.length > MAX_VERSIONS_PER_PROJECT) {
         prunedVersions.push(newVersions.shift()!);
       }

       const updatedProject: Project = {
         ...project,
         versions: newVersions,
         currentVersionIndex: newVersions.length - 1,
       };

       set((state) => ({
         projects: state.projects.map((p) =>
           p.id === activeProjectId ? updatedProject : p
         ),
       }));

       dbService.saveVersion(version);
       dbService.saveProject(updatedProject);
       if (removedVersions.length > 0) {
         dbService.deleteVersions(removedVersions.map((v) => v.id));
       }
       if (prunedVersions.length > 0) {
         dbService.deleteVersions(prunedVersions.map((v) => v.id));
       }
     },

     goToVersion: (index) => {
       const { activeProjectId } = get();
       if (!activeProjectId) return;

       set((state) => ({
         projects: state.projects.map((p) =>
           p.id === activeProjectId ? { ...p, currentVersionIndex: index } : p
         ),
       }));
     },

     getActiveProject: () => {
       const { projects, activeProjectId } = get();
       return projects.find((p) => p.id === activeProjectId);
     },

     loadProjects: async () => {
       const projects = await dbService.getAllProjects();
       projectCounter = projects.length;
       set({
         projects,
         activeProjectId: projects[0]?.id || null,
       });
     },
   }));
   ```

4. Run test — verify pass.

---

### Phase 6: UI Components

#### Task 6.1 — Header component

**Files:** `src/components/Layout/Header.tsx`

**Implementation:**
```tsx
export function Header() {
  return (
    <header style={{
      height: 48,
      display: 'flex',
      alignItems: 'center',
      padding: '0 16px',
      borderBottom: '1px solid var(--border)',
      background: 'var(--bg-panel)',
      fontFamily: 'var(--font-heading)',
      fontWeight: 300,
      fontSize: 18,
      letterSpacing: '-0.02em',
    }}>
      AI Image Editor
    </header>
  );
}
```

**Verification:** Component renders app title. Visual check in browser.

---

#### Task 6.2 — TabBar component

**Files:** `src/components/TabBar.tsx`

**Implementation:**
```tsx
import { useState, useRef, useEffect } from 'react';
import { useProjectStore } from '../stores/projectStore';

export function TabBar() {
  const { projects, activeProjectId, createProject, setActiveProject, closeProject, renameProject } = useProjectStore();
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (renamingId && inputRef.current) inputRef.current.focus();
  }, [renamingId]);

  const handleRename = (id: string) => {
    if (renameValue.trim()) {
      renameProject(id, renameValue.trim());
    }
    setRenamingId(null);
    setMenuOpenId(null);
  };

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      background: 'var(--bg-panel)',
      borderBottom: '1px solid var(--border)',
      height: 36,
      paddingLeft: 8,
      gap: 2,
      overflowX: 'auto',
    }}>
      {projects.map((project) => (
        <div key={project.id} style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
          <button
            onClick={() => setActiveProject(project.id)}
            style={{
              background: activeProjectId === project.id ? 'var(--bg-primary)' : 'transparent',
              color: activeProjectId === project.id ? 'var(--text-primary)' : 'var(--text-secondary)',
              border: 'none',
              borderBottom: activeProjectId === project.id ? '2px solid var(--accent)' : '2px solid transparent',
              padding: '6px 12px',
              fontSize: 12,
              fontFamily: 'var(--font-body)',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            {renamingId === project.id ? (
              <input
                ref={inputRef}
                value={renameValue}
                onChange={(e) => setRenameValue(e.target.value)}
                onBlur={() => handleRename(project.id)}
                onKeyDown={(e) => e.key === 'Enter' && handleRename(project.id)}
                style={{
                  background: 'transparent',
                  border: '1px solid var(--accent)',
                  color: 'var(--text-primary)',
                  fontSize: 12,
                  width: 100,
                  padding: '0 4px',
                  outline: 'none',
                }}
              />
            ) : (
              project.name
            )}
          </button>

          <button
            onClick={() => setMenuOpenId(menuOpenId === project.id ? null : project.id)}
            className="btn-icon"
            style={{ padding: 2, fontSize: 10 }}
          >
            ...
          </button>

          {menuOpenId === project.id && (
            <div style={{
              position: 'absolute',
              top: '100%',
              left: 0,
              background: 'var(--bg-card)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-sm)',
              zIndex: 100,
              minWidth: 100,
            }}>
              <button
                onClick={() => { setRenamingId(project.id); setRenameValue(project.name); setMenuOpenId(null); }}
                style={{ display: 'block', width: '100%', padding: '6px 12px', background: 'none', border: 'none', color: 'var(--text-primary)', fontSize: 12, cursor: 'pointer', textAlign: 'left' }}
              >
                Rename
              </button>
              {projects.length > 1 && (
                <button
                  onClick={() => { closeProject(project.id); setMenuOpenId(null); }}
                  style={{ display: 'block', width: '100%', padding: '6px 12px', background: 'none', border: 'none', color: '#e55', fontSize: 12, cursor: 'pointer', textAlign: 'left' }}
                >
                  Close
                </button>
              )}
            </div>
          )}
        </div>
      ))}

      <button
        onClick={createProject}
        className="btn-icon"
        style={{ padding: '4px 8px', fontSize: 14, flexShrink: 0 }}
      >
        +
      </button>
    </div>
  );
}
```

**Verification:** Tabs render, can create/switch/rename/close. Visual check.

---

#### Task 6.3 — Toolbar component

**Files:** `src/components/Canvas/Toolbar.tsx`

**Implementation:**
```tsx
import { useEditorStore } from '../../stores/editorStore';
import type { ToolType } from '../../types';

const tools: { type: ToolType; label: string; icon: string }[] = [
  { type: 'select', label: 'Select', icon: '↖' },
  { type: 'brush', label: 'Brush', icon: '✏' },
  { type: 'rectangle', label: 'Rect', icon: '▭' },
  { type: 'circle', label: 'Circle', icon: '○' },
  { type: 'text', label: 'Text', icon: 'T' },
  { type: 'eraser', label: 'Eraser', icon: '⌫' },
];

export function Toolbar() {
  const { activeTool, setActiveTool } = useEditorStore();

  return (
    <div className="glass-panel" style={{
      display: 'flex',
      flexDirection: 'column',
      gap: 4,
      padding: 8,
      width: 48,
      alignItems: 'center',
    }}>
      {tools.map((tool) => (
        <button
          key={tool.type}
          className={`btn-icon ${activeTool === tool.type ? 'active' : ''}`}
          onClick={() => setActiveTool(tool.type)}
          title={tool.label}
          style={{ width: 32, height: 32, fontSize: 16 }}
        >
          {tool.icon}
        </button>
      ))}

      <div style={{ height: 1, background: 'var(--border)', width: '80%', margin: '4px 0' }} />

      <button
        className="btn-icon"
        title="Clear Annotations"
        style={{ width: 32, height: 32, fontSize: 12, color: 'var(--text-muted)' }}
        onClick={() => {
          // Will dispatch canvas clear event
          window.dispatchEvent(new CustomEvent('clear-annotations'));
        }}
      >
        CLR
      </button>
    </div>
  );
}
```

**Verification:** Tool buttons render, active state toggles on click.

---

#### Task 6.4 — ToolSettings component

**Files:** `src/components/Canvas/ToolSettings.tsx`

**Implementation:**
```tsx
import { useEditorStore } from '../../stores/editorStore';

export function ToolSettings() {
  const { activeTool, toolSettings, updateToolSettings } = useEditorStore();

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      gap: 16,
      padding: '6px 16px',
      background: 'var(--bg-panel)',
      borderBottom: '1px solid var(--border)',
      fontSize: 12,
      color: 'var(--text-secondary)',
    }}>
      {(activeTool === 'brush' || activeTool === 'eraser') && (
        <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          Size
          <input
            type="range"
            min={1}
            max={50}
            value={toolSettings.brushSize}
            onChange={(e) => updateToolSettings({ brushSize: Number(e.target.value) })}
            style={{ width: 80 }}
          />
          <span style={{ minWidth: 20 }}>{toolSettings.brushSize}</span>
        </label>
      )}

      {activeTool !== 'eraser' && activeTool !== 'select' && (
        <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          Color
          <input
            type="color"
            value={toolSettings.color}
            onChange={(e) => updateToolSettings({ color: e.target.value })}
            style={{ width: 24, height: 24, border: 'none', background: 'none', cursor: 'pointer' }}
          />
        </label>
      )}

      {activeTool !== 'select' && (
        <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          Opacity
          <input
            type="range"
            min={0.1}
            max={1}
            step={0.1}
            value={toolSettings.opacity}
            onChange={(e) => updateToolSettings({ opacity: Number(e.target.value) })}
            style={{ width: 60 }}
          />
        </label>
      )}

      {activeTool === 'text' && (
        <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          Font Size
          <input
            type="range"
            min={8}
            max={72}
            value={toolSettings.fontSize}
            onChange={(e) => updateToolSettings({ fontSize: Number(e.target.value) })}
            style={{ width: 80 }}
          />
          <span>{toolSettings.fontSize}px</span>
        </label>
      )}
    </div>
  );
}
```

**Verification:** Settings controls appear/hide based on active tool. Values update store.

---

#### Task 6.5 — ImageCanvas component (Fabric.js)

**Files:** `src/components/Canvas/ImageCanvas.tsx`

**Implementation:**
```tsx
import { useRef, useEffect, useCallback } from 'react';
import { Canvas, PencilBrush, Rect, Circle, IText, FabricImage } from 'fabric';
import { useEditorStore } from '../../stores/editorStore';
import { useProjectStore } from '../../stores/projectStore';

export function ImageCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fabricRef = useRef<Canvas | null>(null);
  const { activeTool, toolSettings } = useEditorStore();
  const activeProject = useProjectStore((s) => s.getActiveProject());

  // Initialize Fabric.js canvas
  useEffect(() => {
    if (!canvasRef.current || fabricRef.current) return;

    const canvas = new Canvas(canvasRef.current, {
      width: 800,
      height: 600,
      backgroundColor: '#141414',
    });
    fabricRef.current = canvas;

    // Handle resize
    const resize = () => {
      const parent = canvasRef.current?.parentElement;
      if (parent && fabricRef.current) {
        fabricRef.current.setDimensions({
          width: parent.clientWidth,
          height: parent.clientHeight,
        });
      }
    };
    window.addEventListener('resize', resize);
    resize();

    return () => {
      window.removeEventListener('resize', resize);
      canvas.dispose();
      fabricRef.current = null;
    };
  }, []);

  // Update tool mode
  useEffect(() => {
    const canvas = fabricRef.current;
    if (!canvas) return;

    canvas.isDrawingMode = activeTool === 'brush' || activeTool === 'eraser';
    canvas.selection = activeTool === 'select';

    if (canvas.isDrawingMode) {
      const brush = new PencilBrush(canvas);
      brush.width = toolSettings.brushSize;
      brush.color = activeTool === 'eraser' ? 'rgba(0,0,0,1)' : toolSettings.color;
      // For eraser, objects will be removed via clear-annotations; eraser marks in white to show intent
      canvas.freeDrawingBrush = brush;
    }
  }, [activeTool, toolSettings]);

  // Handle shape drawing (rectangle, circle, text)
  useEffect(() => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    if (activeTool !== 'rectangle' && activeTool !== 'circle' && activeTool !== 'text') return;

    const handleMouseDown = (opt: any) => {
      const pointer = canvas.getScenePoint(opt.e);

      if (activeTool === 'rectangle') {
        const rect = new Rect({
          left: pointer.x,
          top: pointer.y,
          width: 100,
          height: 80,
          fill: 'transparent',
          stroke: toolSettings.color,
          strokeWidth: 2,
          opacity: toolSettings.opacity,
        });
        canvas.add(rect);
        canvas.setActiveObject(rect);
      } else if (activeTool === 'circle') {
        const circle = new Circle({
          left: pointer.x,
          top: pointer.y,
          radius: 50,
          fill: 'transparent',
          stroke: toolSettings.color,
          strokeWidth: 2,
          opacity: toolSettings.opacity,
        });
        canvas.add(circle);
        canvas.setActiveObject(circle);
      } else if (activeTool === 'text') {
        const text = new IText('Type here', {
          left: pointer.x,
          top: pointer.y,
          fontSize: toolSettings.fontSize,
          fill: toolSettings.color,
          fontFamily: 'Hanken Grotesk',
          opacity: toolSettings.opacity,
        });
        canvas.add(text);
        canvas.setActiveObject(text);
      }
    };

    canvas.on('mouse:down', handleMouseDown);
    return () => { canvas.off('mouse:down', handleMouseDown); };
  }, [activeTool, toolSettings]);

  // Clear annotations event
  useEffect(() => {
    const handleClear = () => {
      const canvas = fabricRef.current;
      if (!canvas) return;
      // Remove all objects except the background image
      const objects = canvas.getObjects().filter((obj: any) => obj !== canvas.backgroundImage);
      objects.forEach((obj: any) => canvas.remove(obj));
      canvas.requestRenderAll();
    };
    window.addEventListener('clear-annotations', handleClear);
    return () => window.removeEventListener('clear-annotations', handleClear);
  }, []);

  // Load current version image
  useEffect(() => {
    const canvas = fabricRef.current;
    if (!canvas || !activeProject) return;

    const version = activeProject.versions[activeProject.currentVersionIndex];
    if (!version) {
      canvas.backgroundImage = undefined;
      canvas.requestRenderAll();
      return;
    }

    const img = new Image();
    img.onload = () => {
      const fabricImg = new FabricImage(img, {
        scaleX: canvas.width! / img.width,
        scaleY: canvas.height! / img.height,
      });
      canvas.backgroundImage = fabricImg;
      canvas.requestRenderAll();
    };
    img.src = `data:image/png;base64,${version.imageData}`;
  }, [activeProject?.currentVersionIndex, activeProject?.versions.length]);

  // Export methods exposed via ref or global
  const exportAnnotated = useCallback((): string => {
    const canvas = fabricRef.current;
    if (!canvas) return '';
    return canvas.toDataURL({ format: 'png' }).replace('data:image/png;base64,', '');
  }, []);

  const exportOriginal = useCallback((): string => {
    const canvas = fabricRef.current;
    if (!canvas) return '';
    // Temporarily hide annotations
    const objects = canvas.getObjects();
    objects.forEach((obj: any) => obj.set('visible', false));
    canvas.requestRenderAll();
    const data = canvas.toDataURL({ format: 'png' }).replace('data:image/png;base64,', '');
    objects.forEach((obj: any) => obj.set('visible', true));
    canvas.requestRenderAll();
    return data;
  }, []);

  // Expose export functions globally for PromptBar to use
  useEffect(() => {
    (window as any).__canvasExportAnnotated = exportAnnotated;
    (window as any).__canvasExportOriginal = exportOriginal;
  }, [exportAnnotated, exportOriginal]);

  return (
    <div style={{
      flex: 1,
      background: 'var(--bg-canvas)',
      position: 'relative',
      overflow: 'hidden',
    }}>
      {!activeProject?.versions.length && (
        <div style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'var(--text-muted)',
          fontSize: 14,
          fontFamily: 'var(--font-body)',
          pointerEvents: 'none',
          zIndex: 1,
        }}>
          Generate an image or upload one to start editing
        </div>
      )}
      <canvas ref={canvasRef} />
    </div>
  );
}
```

**Verification:** Canvas renders, tools draw annotations, background image loads from active version.

---

#### Task 6.6 — PromptInput component

**Files:** `src/components/PromptBar/PromptInput.tsx`

**Implementation:**
```tsx
interface Props {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (prompt: string) => void;
  disabled: boolean;
}

export function PromptInput({ value, onChange, onSubmit, disabled }: Props) {
  const handleSubmit = () => {
    if (value.trim() && !disabled) {
      onSubmit(value.trim());
    }
  };

  return (
    <input
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
      placeholder="Describe what to generate or edit..."
      disabled={disabled}
      style={{
        flex: 1,
        background: 'var(--bg-primary)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--radius-sm)',
        padding: '8px 12px',
        color: 'var(--text-primary)',
        fontSize: 13,
        fontFamily: 'var(--font-body)',
        outline: 'none',
      }}
    />
  );
}
```

---

#### Task 6.7 — ReferenceImages component

**Files:** `src/components/PromptBar/ReferenceImages.tsx`

**Implementation:**
```tsx
import { useRef } from 'react';
import { useEditorStore } from '../../stores/editorStore';

export function ReferenceImages() {
  const { referenceImages, addReferenceImage, removeReferenceImage } = useEditorStore();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handlePaste = (e: React.ClipboardEvent) => {
    const items = e.clipboardData.items;
    for (const item of items) {
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) addReferenceImage(file);
      }
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    for (const file of e.dataTransfer.files) {
      if (file.type.startsWith('image/')) {
        addReferenceImage(file);
      }
    }
  };

  return (
    <div
      onPaste={handlePaste}
      onDrop={handleDrop}
      onDragOver={(e) => e.preventDefault()}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 6,
        minHeight: 40,
      }}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={(e) => {
          if (e.target.files) {
            Array.from(e.target.files).forEach(addReferenceImage);
          }
        }}
        style={{ display: 'none' }}
      />

      <button
        className="btn-icon"
        onClick={() => fileInputRef.current?.click()}
        title="Add reference image"
        style={{ fontSize: 18, flexShrink: 0 }}
      >
        +
      </button>

      {referenceImages.map((file, i) => (
        <div key={i} style={{ position: 'relative', width: 36, height: 36, flexShrink: 0 }}>
          <img
            src={URL.createObjectURL(file)}
            alt={`ref-${i}`}
            style={{
              width: 36,
              height: 36,
              objectFit: 'cover',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--border)',
            }}
          />
          <button
            onClick={() => removeReferenceImage(i)}
            style={{
              position: 'absolute',
              top: -4,
              right: -4,
              width: 14,
              height: 14,
              borderRadius: '50%',
              background: '#e55',
              border: 'none',
              color: 'white',
              fontSize: 8,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            x
          </button>
        </div>
      ))}
    </div>
  );
}
```

---

#### Task 6.8 — GenerateButton component

**Files:** `src/components/PromptBar/GenerateButton.tsx`

**Implementation:**
```tsx
interface Props {
  onClick: () => void;
  disabled: boolean;
  isGenerating: boolean;
}

export function GenerateButton({ onClick, disabled, isGenerating }: Props) {
  return (
    <button
      className="btn-primary"
      onClick={onClick}
      disabled={disabled || isGenerating}
      style={{ flexShrink: 0, minWidth: 100 }}
    >
      {isGenerating ? 'Generating...' : 'Generate'}
    </button>
  );
}
```

---

#### Task 6.9 — VersionTimeline + VersionThumb components

**Files:** `src/components/Timeline/VersionTimeline.tsx`, `src/components/Timeline/VersionThumb.tsx`

**VersionThumb:**
```tsx
import type { Version } from '../../types';

interface Props {
  version: Version;
  index: number;
  isActive: boolean;
  onClick: () => void;
}

export function VersionThumb({ version, index, isActive, onClick }: Props) {
  return (
    <button
      onClick={onClick}
      style={{
        flexShrink: 0,
        width: 80,
        height: 60,
        borderRadius: 'var(--radius-sm)',
        border: isActive ? '2px solid var(--accent)' : '1px solid var(--border)',
        overflow: 'hidden',
        cursor: 'pointer',
        background: 'var(--bg-canvas)',
        padding: 0,
        position: 'relative',
      }}
    >
      {version.imageData && (
        <img
          src={`data:image/png;base64,${version.thumbnail || version.imageData}`}
          alt={`Version ${index + 1}`}
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
        />
      )}
      <span style={{
        position: 'absolute',
        bottom: 2,
        left: 4,
        fontSize: 9,
        color: 'var(--text-muted)',
        background: 'rgba(0,0,0,0.6)',
        padding: '0 3px',
        borderRadius: 2,
      }}>
        v{index + 1}
      </span>
    </button>
  );
}
```

**VersionTimeline:**
```tsx
import { useProjectStore } from '../../stores/projectStore';
import { VersionThumb } from './VersionThumb';

export function VersionTimeline() {
  const activeProject = useProjectStore((s) => s.getActiveProject());
  const goToVersion = useProjectStore((s) => s.goToVersion);

  if (!activeProject || activeProject.versions.length === 0) return null;

  const handleGoTo = (index: number) => {
    if (index !== activeProject.currentVersionIndex) {
      goToVersion(index); // Navigation is non-destructive; confirmation happens on next edit
    }
  };

  return (
    <div style={{
      display: 'flex',
      gap: 8,
      padding: '8px 16px',
      overflowX: 'auto',
      background: 'var(--bg-panel)',
      borderTop: '1px solid var(--border)',
      minHeight: 76,
      alignItems: 'center',
    }}>
      {activeProject.versions.map((version, index) => (
        <VersionThumb
          key={version.id}
          version={version}
          index={index}
          isActive={index === activeProject.currentVersionIndex}
          onClick={() => handleGoTo(index)}
        />
      ))}
    </div>
  );
}
```

**Verification:** Timeline shows version thumbnails, clicking navigates with confirmation.

---

#### Task 6.10 — Workspace layout + prompt bar integration

**Files:** `src/components/Layout/Workspace.tsx`

**Implementation:**
```tsx
import { useState } from 'react';
import toast from 'react-hot-toast';
import { ImageCanvas } from '../Canvas/ImageCanvas';
import { Toolbar } from '../Canvas/Toolbar';
import { ToolSettings } from '../Canvas/ToolSettings';
import { PromptInput } from '../PromptBar/PromptInput';
import { ReferenceImages } from '../PromptBar/ReferenceImages';
import { GenerateButton } from '../PromptBar/GenerateButton';
import { VersionTimeline } from '../Timeline/VersionTimeline';
import { useEditorStore } from '../../stores/editorStore';
import { useProjectStore } from '../../stores/projectStore';
import { apiService } from '../../services/api';

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      resolve(result.split(',')[1]); // strip data:...;base64,
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export function Workspace() {
  const [promptValue, setPromptValue] = useState('');
  const { isGenerating, setIsGenerating, referenceImages, clearReferenceImages } = useEditorStore();
  const { addVersion, getActiveProject } = useProjectStore();

  const handleGenerate = async (prompt: string) => {
    if (isGenerating || !prompt.trim()) return;
    setIsGenerating(true);

    try {
      const activeProject = getActiveProject();
      const hasImage = activeProject && activeProject.versions.length > 0;

      // Check if editing from a past version — confirm overwrite
      if (activeProject && activeProject.currentVersionIndex < activeProject.versions.length - 1) {
        const versionsAfter = activeProject.versions.length - activeProject.currentVersionIndex - 1;
        const confirmed = window.confirm(
          `This will replace ${versionsAfter} version(s) after this point. Continue?`
        );
        if (!confirmed) {
          setIsGenerating(false);
          return;
        }
      }

      // Convert reference images to base64
      const refBase64 = await Promise.all(referenceImages.map(fileToBase64));

      let result;

      if (hasImage) {
        // Edit mode — export canvas
        const annotatedImage = (window as any).__canvasExportAnnotated?.() || '';
        const originalImage = (window as any).__canvasExportOriginal?.() || '';

        if (!annotatedImage) {
          // No image on canvas, treat as generation
          result = await apiService.generate({ prompt });
        } else {
          result = await apiService.edit({
            annotatedImage,
            originalImage,
            referenceImages: refBase64,
            prompt,
          });
        }
      } else {
        // Generate mode — text only
        result = await apiService.generate({ prompt });
      }

      addVersion({
        imageData: result.image,
        prompt,
        referenceImages: refBase64,
      });

      if (result.text) {
        toast(result.text, { className: 'toast-custom', duration: 4000 });
      }

      clearReferenceImages();
      setPromptValue('');
    } catch (error: any) {
      toast.error(error.message || 'Generation failed', { className: 'toast-custom' });
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
      <ToolSettings />
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        <Toolbar />
        <ImageCanvas />
      </div>

      {/* Prompt Bar */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: '8px 16px',
        background: 'var(--bg-panel)',
        borderTop: '1px solid var(--border)',
      }}>
        <ReferenceImages />
        <PromptInput
          value={promptValue}
          onChange={setPromptValue}
          onSubmit={handleGenerate}
          disabled={isGenerating}
        />
        <GenerateButton
          onClick={() => handleGenerate(promptValue)}
          disabled={!promptValue.trim()}
          isGenerating={isGenerating}
        />
      </div>

      <VersionTimeline />
    </div>
  );
}
```

---

#### Task 6.11 — App root + Toast provider

**Files:** `src/components/App.tsx`, `src/main.tsx`

**App.tsx:**
```tsx
import { useEffect } from 'react';
import { Toaster } from 'react-hot-toast';
import { Header } from './Layout/Header';
import { TabBar } from './TabBar';
import { Workspace } from './Layout/Workspace';
import { useProjectStore } from '../stores/projectStore';

export function App() {
  const { projects, loadProjects, createProject } = useProjectStore();

  useEffect(() => {
    loadProjects().then(() => {
      // Create default project if none exist
      if (useProjectStore.getState().projects.length === 0) {
        createProject();
      }
    });
  }, []);

  return (
    <>
      <Header />
      <TabBar />
      <Workspace />
      <Toaster
        position="top-right"
        toastOptions={{ className: 'toast-custom', duration: 3000 }}
      />
    </>
  );
}
```

**main.tsx:**
```tsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './components/App';
import './theme/index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
```

**Verification:** `npm run dev:all` — full app loads with dark theme, tab bar, canvas, toolbar, prompt bar, and timeline. Can type a prompt and hit Generate (will fail with API error if no key set — that's expected).

---

### Phase 7: Integration Testing

#### Task 7.1 — End-to-end wiring test

**Manual verification checklist:**
1. Start both servers: `npm run dev:all`
2. App loads with "Project 1" tab and empty canvas
3. Type a prompt → click Generate → image appears on canvas + version 1 in timeline
4. Draw annotations on image → type edit prompt → Generate → new version appears
5. Click version 1 thumbnail → canvas shows version 1
6. Create new tab → independent workspace
7. Upload reference image → thumbnail appears in prompt bar
8. Paste screenshot (Ctrl+V on reference area) → thumbnail appears
9. Close a tab → remaining tab becomes active
10. Rename a tab via "..." menu

---

## Task Summary

| Phase | Tasks | Description |
|-------|-------|-------------|
| 1. Scaffolding | 1.1–1.2 | Vite + React + Express setup |
| 2. Types & Theme | 2.1–2.2 | TypeScript interfaces + Six Corners CSS |
| 3. Storage & Services | 3.1–3.2 | IndexedDB + API client |
| 4. Backend Routes | 4.1–4.3 | Gemini service + generate + edit routes |
| 5. Zustand Stores | 5.1–5.2 | Editor store + project store |
| 6. UI Components | 6.1–6.11 | All React components |
| 7. Integration | 7.1 | End-to-end wiring verification |

**Total: 20 tasks across 7 phases**
