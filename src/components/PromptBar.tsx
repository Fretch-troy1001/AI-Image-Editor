import { useState, useRef } from 'react';
import toast from 'react-hot-toast';
import { useEditorStore } from '../stores/editorStore';
import { useProjectStore } from '../stores/projectStore';
import { apiService } from '../services/api';
import type { Version } from '../types';

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

export function PromptBar() {
  const [prompt, setPrompt] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { referenceImages, isGenerating, setIsGenerating, addReferenceImage, removeReferenceImage, clearReferenceImages } =
    useEditorStore();
  const { activeProjectId, addVersion, createProject, getActiveProject } = useProjectStore();

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    for (const file of files) {
      const reader = new FileReader();
      reader.onload = () => addReferenceImage(reader.result as string);
      reader.readAsDataURL(file);
    }
    e.target.value = '';
  };

  const getCanvasDataUrl = (): string | null => {
    const canvas = (window as any).__fabricCanvas;
    if (!canvas) return null;

    // Save current viewport transform, then reset to capture the full scene
    const vpt = [...canvas.viewportTransform!];
    canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);

    // Get bounding box of all objects to export just the content area
    const objects = canvas.getObjects();
    if (objects.length === 0) return null;

    // Find bounds of all objects
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const obj of objects) {
      const bound = obj.getBoundingRect();
      minX = Math.min(minX, bound.left);
      minY = Math.min(minY, bound.top);
      maxX = Math.max(maxX, bound.left + bound.width);
      maxY = Math.max(maxY, bound.top + bound.height);
    }

    const dataUrl = canvas.toDataURL({
      format: 'png',
      left: minX,
      top: minY,
      width: maxX - minX,
      height: maxY - minY,
    });

    // Restore viewport
    canvas.setViewportTransform(vpt);

    return dataUrl;
  };

  const stripBase64Prefix = (dataUrl: string): string => {
    return dataUrl.replace(/^data:image\/[a-z]+;base64,/, '');
  };

  const handleSubmit = async () => {
    if (!prompt.trim() || isGenerating) return;

    setIsGenerating(true);

    try {
      let projectId = activeProjectId;
      if (!projectId) {
        const project = await createProject('Untitled');
        projectId = project.id;
      }

      const project = getActiveProject();
      const hasExistingImage = project && project.currentVersionIndex >= 0;

      let result;

      if (hasExistingImage) {
        // Edit mode — send annotated canvas + original
        const annotatedDataUrl = getCanvasDataUrl();
        if (!annotatedDataUrl) {
          toast.error('Canvas not ready');
          return;
        }

        const currentVersion = project!.versions[project!.currentVersionIndex];

        result = await apiService.edit({
          annotatedImage: stripBase64Prefix(annotatedDataUrl),
          originalImage: currentVersion.imageData,
          referenceImages: referenceImages.map(stripBase64Prefix),
          prompt: prompt.trim(),
        });
      } else {
        // Generate mode — new image from prompt (+ optional reference images)
        result = await apiService.generate({
          prompt: prompt.trim(),
          referenceImages: referenceImages.length > 0 ? referenceImages.map(stripBase64Prefix) : undefined,
        });
      }

      const version: Version = {
        id: generateId(),
        imageData: result.image,
        prompt: prompt.trim(),
        referenceImages: referenceImages.map(stripBase64Prefix),
        thumbnail: result.image.slice(0, 100),
        timestamp: new Date().toISOString(),
      };

      await addVersion(projectId, version);
      setPrompt('');
      clearReferenceImages();
      toast.success(hasExistingImage ? 'Image edited' : 'Image generated');
    } catch (error: any) {
      toast.error(error.message || 'Something went wrong');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className="prompt-bar glass-panel">
      {referenceImages.length > 0 && (
        <div className="reference-images">
          {referenceImages.map((img, i) => (
            <div key={i} className="ref-thumb">
              <img src={img} alt={`Reference ${i + 1}`} />
              <button className="ref-remove" onClick={() => removeReferenceImage(i)}>
                &times;
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="prompt-row">
        <button
          className="btn-icon"
          onClick={() => fileInputRef.current?.click()}
          title="Upload reference image"
          aria-label="Upload reference image"
        >
          <svg width="18" height="18" viewBox="0 0 16 16" fill="none">
            <path d="M14 10v2a2 2 0 01-2 2H4a2 2 0 01-2-2v-2M8 2v8M5 5l3-3 3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={handleUpload}
          style={{ display: 'none' }}
        />

        <textarea
          className="prompt-input"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={
            getActiveProject()?.currentVersionIndex !== undefined &&
            getActiveProject()!.currentVersionIndex >= 0
              ? 'Describe what to change...'
              : 'Describe the image to generate...'
          }
          rows={1}
          disabled={isGenerating}
        />

        <button
          className="btn-primary"
          onClick={handleSubmit}
          disabled={!prompt.trim() || isGenerating}
        >
          {isGenerating ? 'Working...' : 'Send'}
        </button>
      </div>
    </div>
  );
}
