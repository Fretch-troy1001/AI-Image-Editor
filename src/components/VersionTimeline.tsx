import { useProjectStore } from '../stores/projectStore';

export function VersionTimeline() {
  const { getActiveProject, goToVersion } = useProjectStore();
  const project = getActiveProject();

  if (!project || project.versions.length === 0) {
    return (
      <div className="version-timeline glass-panel">
        <div className="timeline-header">History</div>
        <div className="timeline-empty">No versions yet</div>
      </div>
    );
  }

  return (
    <div className="version-timeline glass-panel">
      <div className="timeline-header">History</div>
      <div className="timeline-list">
        {project.versions.map((version, index) => (
          <div
            key={version.id}
            className={`timeline-item ${index === project.currentVersionIndex ? 'active' : ''}`}
            onClick={() => goToVersion(project.id, index)}
            title={version.prompt}
          >
            <div className="timeline-thumb">
              <img
                src={`data:image/png;base64,${version.imageData}`}
                alt={`Version ${index + 1}`}
                loading="lazy"
              />
            </div>
            <div className="timeline-info">
              <span className="timeline-index">v{index + 1}</span>
              <span className="timeline-prompt">{version.prompt}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
