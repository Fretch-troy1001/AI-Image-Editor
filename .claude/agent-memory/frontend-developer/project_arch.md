---
name: AI Image Editor project architecture
description: Key architectural facts about the AI Image Editor project — stack, config quirks, and established patterns
type: project
---

## Stack
- React 19, TypeScript 5.9, Vite 8
- Zustand for state management
- Fabric.js for canvas editing
- react-hot-toast for notifications
- idb for IndexedDB storage
- Express backend on port 3001 (proxied from Vite at /api)

## Styling
- Plain CSS with CSS custom properties (no Tailwind, no CSS Modules, no CSS-in-JS)
- Theme defined in `src/index.css` — Six Corners dark theme
- CSS variables: --bg-primary, --bg-canvas, --bg-panel, --bg-card, --accent, --accent-hover, --text-primary, --text-secondary, --text-muted, --border, --border-active
- Font vars: --font-heading (Fraunces serif), --font-body (Hanken Grotesk sans)
- Radius vars: --radius-sm (4px), --radius-md (8px), --radius-lg (12px)
- Utility classes: .glass-panel, .btn-primary, .btn-icon, .btn-icon.active, .toast-custom

## TypeScript config quirks
- `tsconfig.app.json` excludes test files (src/**/__tests__/**, *.test.ts, *.test.tsx) — added in Phase 2 to prevent `global` type errors in test files being caught by the production build
- `tsconfig.node.json` has types: ["node", "vitest/config"] — needed for vite.config.ts `test` property to type-check

## Test setup
- Vitest with jsdom environment
- @testing-library/react and @testing-library/jest-dom
- Setup file: src/test-setup.ts (imports @testing-library/jest-dom)
- Tests run with: npx vitest --run

## Core types (src/types/index.ts)
- Project, Version, ToolType, ToolSettings, EditorState, GenerateRequest, EditRequest, GenerateResponse
