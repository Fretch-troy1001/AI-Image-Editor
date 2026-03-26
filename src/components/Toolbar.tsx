import { useEditorStore } from '../stores/editorStore';
import type { ToolType } from '../types';

const tools: { type: ToolType; label: string; icon: string }[] = [
  { type: 'brush', label: 'Brush', icon: 'M4 12l1.5-1.5L12 4l2 2-6.5 6.5L4 14v-2z' },
  { type: 'rectangle', label: 'Rectangle', icon: 'M3 4h10v8H3z' },
  { type: 'circle', label: 'Circle', icon: 'M8 4a4 4 0 100 8 4 4 0 000-8z' },
  { type: 'text', label: 'Text', icon: 'M4 4h8M8 4v8' },
  { type: 'eraser', label: 'Eraser', icon: 'M5 12l6-6 2 2-6 6H5v-2z' },
  { type: 'select', label: 'Select', icon: 'M3 3l4 12 2-5 5-2L3 3z' },
  { type: 'hand', label: 'Hand (Pan)', icon: 'M8 1v4M5.5 2.5L7 5M10.5 2.5L9 5M4 6h8v2.5c0 2.5-1.5 5-4 6.5-2.5-1.5-4-4-4-6.5V6z' },
];

export function Toolbar() {
  const { activeTool, setTool, toolSettings, updateToolSettings } = useEditorStore();

  return (
    <div className="toolbar glass-panel">
      <div className="tool-buttons">
        {tools.map((tool) => (
          <button
            key={tool.type}
            className={`btn-icon ${activeTool === tool.type ? 'active' : ''}`}
            onClick={() => setTool(tool.type)}
            title={tool.label}
            aria-label={tool.label}
          >
            <svg width="18" height="18" viewBox="0 0 16 16" fill="none">
              <path d={tool.icon} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        ))}
      </div>

      <div className="tool-settings">
        <label className="setting-row">
          <span className="setting-label">Size</span>
          <input
            type="range"
            min="1"
            max="50"
            value={toolSettings.brushSize}
            onChange={(e) => updateToolSettings({ brushSize: Number(e.target.value) })}
          />
          <span className="setting-value">{toolSettings.brushSize}</span>
        </label>

        <label className="setting-row">
          <span className="setting-label">Color</span>
          <input
            type="color"
            value={toolSettings.color}
            onChange={(e) => updateToolSettings({ color: e.target.value })}
          />
        </label>

        <label className="setting-row">
          <span className="setting-label">Opacity</span>
          <input
            type="range"
            min="0.1"
            max="1"
            step="0.1"
            value={toolSettings.opacity}
            onChange={(e) => updateToolSettings({ opacity: Number(e.target.value) })}
          />
          <span className="setting-value">{Math.round(toolSettings.opacity * 100)}%</span>
        </label>

        {activeTool === 'text' && (
          <label className="setting-row">
            <span className="setting-label">Font</span>
            <input
              type="range"
              min="8"
              max="72"
              value={toolSettings.fontSize}
              onChange={(e) => updateToolSettings({ fontSize: Number(e.target.value) })}
            />
            <span className="setting-value">{toolSettings.fontSize}</span>
          </label>
        )}
      </div>
    </div>
  );
}
