import { describe, it, expect, beforeEach } from 'vitest';
import { useEditorStore } from '../editorStore';

describe('editorStore', () => {
  beforeEach(() => {
    useEditorStore.setState({
      activeTool: 'brush',
      toolSettings: { brushSize: 4, color: '#ff0000', opacity: 1, fontSize: 16 },
      referenceImages: [],
      isGenerating: false,
    });
  });

  it('sets active tool', () => {
    useEditorStore.getState().setTool('rectangle');
    expect(useEditorStore.getState().activeTool).toBe('rectangle');
  });

  it('updates tool settings partially', () => {
    useEditorStore.getState().updateToolSettings({ brushSize: 10 });
    expect(useEditorStore.getState().toolSettings.brushSize).toBe(10);
    expect(useEditorStore.getState().toolSettings.color).toBe('#ff0000');
  });

  it('adds and removes reference images', () => {
    useEditorStore.getState().addReferenceImage('data:image/png;base64,abc');
    useEditorStore.getState().addReferenceImage('data:image/png;base64,def');
    expect(useEditorStore.getState().referenceImages).toHaveLength(2);

    useEditorStore.getState().removeReferenceImage(0);
    expect(useEditorStore.getState().referenceImages).toHaveLength(1);
    expect(useEditorStore.getState().referenceImages[0]).toContain('def');
  });

  it('clears reference images', () => {
    useEditorStore.getState().addReferenceImage('data:image/png;base64,abc');
    useEditorStore.getState().clearReferenceImages();
    expect(useEditorStore.getState().referenceImages).toHaveLength(0);
  });

  it('toggles isGenerating', () => {
    useEditorStore.getState().setIsGenerating(true);
    expect(useEditorStore.getState().isGenerating).toBe(true);
  });
});
