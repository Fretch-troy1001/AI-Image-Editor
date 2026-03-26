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

export type ToolType = 'brush' | 'rectangle' | 'circle' | 'text' | 'eraser' | 'select' | 'hand';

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
  referenceImages?: string[];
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
