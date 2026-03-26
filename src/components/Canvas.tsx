import { useEffect, useRef, useCallback } from 'react';
import * as fabric from 'fabric';
import type { TPointerEventInfo, TPointerEvent } from 'fabric';
import { useEditorStore } from '../stores/editorStore';
import { useProjectStore } from '../stores/projectStore';

export function Canvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fabricRef = useRef<fabric.Canvas | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const { activeTool, toolSettings } = useEditorStore();
  const getActiveProject = useProjectStore((s) => s.getActiveProject);
  const activeProjectId = useProjectStore((s) => s.activeProjectId);
  const projects = useProjectStore((s) => s.projects);
  const activeProject = projects.find((p) => p.id === activeProjectId);
  const currentVersionIndex = activeProject?.currentVersionIndex ?? -1;
  const currentVersionId = activeProject?.versions[currentVersionIndex]?.id;

  const initCanvas = useCallback(() => {
    if (!canvasRef.current || fabricRef.current) return;

    const container = containerRef.current;
    if (!container) return;

    const canvas = new fabric.Canvas(canvasRef.current, {
      width: container.clientWidth,
      height: container.clientHeight,
      backgroundColor: '#1a1a1a',
    });

    fabricRef.current = canvas;

    return () => {
      canvas.dispose();
      fabricRef.current = null;
    };
  }, []);

  useEffect(() => {
    const cleanup = initCanvas();
    return cleanup;
  }, [initCanvas]);

  // Update canvas tool mode when activeTool changes
  useEffect(() => {
    const canvas = fabricRef.current;
    if (!canvas) return;

    if (activeTool === 'brush' || activeTool === 'eraser') {
      canvas.isDrawingMode = true;
      const brush = new fabric.PencilBrush(canvas);
      brush.width = toolSettings.brushSize;
      brush.color =
        activeTool === 'eraser'
          ? '#1a1a1a'
          : toolSettings.color;
      canvas.freeDrawingBrush = brush;
    } else {
      canvas.isDrawingMode = false;
    }

    if (activeTool === 'select') {
      canvas.selection = true;
    } else {
      canvas.selection = false;
      canvas.discardActiveObject();
    }

    // Set cursor for hand tool
    if (activeTool === 'hand') {
      canvas.defaultCursor = 'grab';
      canvas.hoverCursor = 'grab';
    } else {
      canvas.defaultCursor = 'default';
      canvas.hoverCursor = 'move';
    }
  }, [activeTool, toolSettings]);

  // Hand tool panning
  useEffect(() => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    if (activeTool !== 'hand') return;

    let isPanning = false;
    let lastX = 0;
    let lastY = 0;

    const onMouseDown = (opt: TPointerEventInfo<TPointerEvent>) => {
      isPanning = true;
      const e = opt.e as MouseEvent;
      lastX = e.clientX;
      lastY = e.clientY;
      canvas.defaultCursor = 'grabbing';
    };

    const onMouseMove = (opt: TPointerEventInfo<TPointerEvent>) => {
      if (!isPanning) return;
      const e = opt.e as MouseEvent;
      const vpt = canvas.viewportTransform!;
      vpt[4] += e.clientX - lastX;
      vpt[5] += e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      canvas.requestRenderAll();
    };

    const onMouseUp = () => {
      isPanning = false;
      canvas.defaultCursor = 'grab';
    };

    canvas.on('mouse:down', onMouseDown);
    canvas.on('mouse:move', onMouseMove);
    canvas.on('mouse:up', onMouseUp);

    return () => {
      canvas.off('mouse:down', onMouseDown);
      canvas.off('mouse:move', onMouseMove);
      canvas.off('mouse:up', onMouseUp);
    };
  }, [activeTool]);

  // Mouse wheel zoom (always active) + middle-click pan
  useEffect(() => {
    const canvas = fabricRef.current;
    if (!canvas) return;

    const onWheel = (opt: fabric.TEvent<WheelEvent>) => {
      const e = opt.e;
      e.preventDefault();
      e.stopPropagation();

      const delta = e.deltaY;
      let zoom = canvas.getZoom();
      zoom *= 0.999 ** delta;
      zoom = Math.min(Math.max(zoom, 0.1), 10);

      const point = canvas.getScenePoint(e);
      canvas.zoomToPoint(point, zoom);
      canvas.requestRenderAll();
    };

    canvas.on('mouse:wheel', onWheel);

    // Middle-click pan (works regardless of active tool)
    let midPanning = false;
    let midLastX = 0;
    let midLastY = 0;

    const onMidDown = (opt: TPointerEventInfo<TPointerEvent>) => {
      const e = opt.e as MouseEvent;
      if (e.button === 1) {
        midPanning = true;
        midLastX = e.clientX;
        midLastY = e.clientY;
        e.preventDefault();
      }
    };

    const onMidMove = (opt: TPointerEventInfo<TPointerEvent>) => {
      if (!midPanning) return;
      const e = opt.e as MouseEvent;
      const vpt = canvas.viewportTransform!;
      vpt[4] += e.clientX - midLastX;
      vpt[5] += e.clientY - midLastY;
      midLastX = e.clientX;
      midLastY = e.clientY;
      canvas.requestRenderAll();
    };

    const onMidUp = () => {
      midPanning = false;
    };

    canvas.on('mouse:down', onMidDown);
    canvas.on('mouse:move', onMidMove);
    canvas.on('mouse:up', onMidUp);

    return () => {
      canvas.off('mouse:wheel', onWheel);
      canvas.off('mouse:down', onMidDown);
      canvas.off('mouse:move', onMidMove);
      canvas.off('mouse:up', onMidUp);
    };
  }, []);

  // Handle shape drawing
  useEffect(() => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    if (activeTool !== 'rectangle' && activeTool !== 'circle' && activeTool !== 'text') return;

    let isDrawing = false;
    let startX = 0;
    let startY = 0;
    let shape: fabric.Object | null = null;

    const onMouseDown = (opt: TPointerEventInfo<TPointerEvent>) => {
      const pointer = canvas.getScenePoint(opt.e);
      startX = pointer.x;
      startY = pointer.y;

      if (activeTool === 'text') {
        const text = new fabric.IText('Type here', {
          left: pointer.x,
          top: pointer.y,
          fontSize: toolSettings.fontSize,
          fill: toolSettings.color,
          opacity: toolSettings.opacity,
          fontFamily: 'Hanken Grotesk',
        });
        canvas.add(text);
        canvas.setActiveObject(text);
        text.enterEditing();
        return;
      }

      isDrawing = true;

      if (activeTool === 'rectangle') {
        shape = new fabric.Rect({
          left: startX,
          top: startY,
          width: 0,
          height: 0,
          fill: 'transparent',
          stroke: toolSettings.color,
          strokeWidth: toolSettings.brushSize,
          opacity: toolSettings.opacity,
        });
      } else {
        shape = new fabric.Ellipse({
          left: startX,
          top: startY,
          rx: 0,
          ry: 0,
          fill: 'transparent',
          stroke: toolSettings.color,
          strokeWidth: toolSettings.brushSize,
          opacity: toolSettings.opacity,
        });
      }

      canvas.add(shape);
    };

    const onMouseMove = (opt: TPointerEventInfo<TPointerEvent>) => {
      if (!isDrawing || !shape) return;
      const pointer = canvas.getScenePoint(opt.e);

      if (activeTool === 'rectangle') {
        const rect = shape as fabric.Rect;
        rect.set({
          width: Math.abs(pointer.x - startX),
          height: Math.abs(pointer.y - startY),
          left: Math.min(pointer.x, startX),
          top: Math.min(pointer.y, startY),
        });
      } else {
        const ellipse = shape as fabric.Ellipse;
        ellipse.set({
          rx: Math.abs(pointer.x - startX) / 2,
          ry: Math.abs(pointer.y - startY) / 2,
          left: Math.min(pointer.x, startX),
          top: Math.min(pointer.y, startY),
        });
      }

      canvas.renderAll();
    };

    const onMouseUp = () => {
      isDrawing = false;
      shape = null;
    };

    canvas.on('mouse:down', onMouseDown);
    canvas.on('mouse:move', onMouseMove);
    canvas.on('mouse:up', onMouseUp);

    return () => {
      canvas.off('mouse:down', onMouseDown);
      canvas.off('mouse:move', onMouseMove);
      canvas.off('mouse:up', onMouseUp);
    };
  }, [activeTool, toolSettings]);

  // Load current version image onto canvas
  useEffect(() => {
    const canvas = fabricRef.current;
    if (!canvas) return;

    const project = getActiveProject();
    if (!project || project.currentVersionIndex < 0) return;

    const version = project.versions[project.currentVersionIndex];
    if (!version) return;

    const img = new Image();
    img.onload = () => {
      canvas.clear();
      canvas.backgroundColor = '#1a1a1a';

      // Reset viewport transform (zoom/pan) so image is centered
      canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);

      const fabricImage = new fabric.FabricImage(img);
      const padding = 40;
      const scale = Math.min(
        (canvas.width! - padding * 2) / img.width,
        (canvas.height! - padding * 2) / img.height,
        1, // Don't upscale small images
      );
      fabricImage.scale(scale);
      fabricImage.set({
        left: (canvas.width! - img.width * scale) / 2,
        top: (canvas.height! - img.height * scale) / 2,
        selectable: false,
        evented: false,
      });

      canvas.add(fabricImage);
      canvas.sendObjectToBack(fabricImage);
      canvas.renderAll();
    };
    img.src = `data:image/png;base64,${version.imageData}`;
  }, [getActiveProject, currentVersionId]);

  // Delete selected objects with Delete/Backspace key
  useEffect(() => {
    const canvas = fabricRef.current;
    if (!canvas) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't delete if user is typing in a text object or input field
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) return;

      const activeObj = canvas.getActiveObject();
      if (!activeObj) return;

      // Don't delete if editing text
      if (activeObj instanceof fabric.IText && activeObj.isEditing) return;

      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();

        // Handle multi-selection
        if (activeObj instanceof fabric.ActiveSelection) {
          const objects = activeObj.getObjects();
          canvas.discardActiveObject();
          objects.forEach((obj) => {
            // Don't delete the background image (non-selectable)
            if (obj.selectable !== false) canvas.remove(obj);
          });
        } else if (activeObj.selectable !== false) {
          canvas.remove(activeObj);
        }

        canvas.requestRenderAll();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Handle paste from clipboard
  useEffect(() => {
    const handlePaste = async (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;

      for (const item of items) {
        if (item.type.startsWith('image/')) {
          e.preventDefault();
          const blob = item.getAsFile();
          if (!blob) continue;

          const reader = new FileReader();
          reader.onload = () => {
            const dataUrl = reader.result as string;
            useEditorStore.getState().addReferenceImage(dataUrl);
          };
          reader.readAsDataURL(blob);
        }
      }
    };

    document.addEventListener('paste', handlePaste);
    return () => document.removeEventListener('paste', handlePaste);
  }, []);

  // Expose canvas for the prompt bar to get annotated image
  useEffect(() => {
    (window as any).__fabricCanvas = fabricRef.current;
    return () => {
      delete (window as any).__fabricCanvas;
    };
  });

  // Handle window resize
  useEffect(() => {
    const handleResize = () => {
      const canvas = fabricRef.current;
      const container = containerRef.current;
      if (!canvas || !container) return;
      canvas.setDimensions({
        width: container.clientWidth,
        height: container.clientHeight,
      });
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return (
    <div className="canvas-container" ref={containerRef}>
      <canvas ref={canvasRef} />
    </div>
  );
}
