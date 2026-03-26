import { describe, it, expect } from 'vitest';
import type { Project, Version, EditorState } from '../index';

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
