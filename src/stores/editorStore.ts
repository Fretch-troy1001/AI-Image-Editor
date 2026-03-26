import { create } from 'zustand';
import type { ToolType, ToolSettings } from '../types';

interface EditorStore {
  activeTool: ToolType;
  toolSettings: ToolSettings;
  referenceImages: string[];
  isGenerating: boolean;
  setTool: (tool: ToolType) => void;
  updateToolSettings: (settings: Partial<ToolSettings>) => void;
  addReferenceImage: (dataUrl: string) => void;
  removeReferenceImage: (index: number) => void;
  clearReferenceImages: () => void;
  setIsGenerating: (value: boolean) => void;
}

const defaultToolSettings: ToolSettings = {
  brushSize: 4,
  color: '#ff0000',
  opacity: 1,
  fontSize: 16,
};

export const useEditorStore = create<EditorStore>((set) => ({
  activeTool: 'brush',
  toolSettings: defaultToolSettings,
  referenceImages: [],
  isGenerating: false,

  setTool: (tool) => set({ activeTool: tool }),

  updateToolSettings: (settings) =>
    set((state) => ({
      toolSettings: { ...state.toolSettings, ...settings },
    })),

  addReferenceImage: (dataUrl) =>
    set((state) => ({
      referenceImages: [...state.referenceImages, dataUrl],
    })),

  removeReferenceImage: (index) =>
    set((state) => ({
      referenceImages: state.referenceImages.filter((_, i) => i !== index),
    })),

  clearReferenceImages: () => set({ referenceImages: [] }),

  setIsGenerating: (value) => set({ isGenerating: value }),
}));
