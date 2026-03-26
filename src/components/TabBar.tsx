import { useProjectStore } from '../stores/projectStore';
import type { Project } from '../types';

export function TabBar() {
  const { projects, activeProjectId, setActiveProject, createProject, deleteProject } =
    useProjectStore();

  const handleNewProject = async () => {
    const name = `Project ${projects.length + 1}`;
    await createProject(name);
  };

  return (
    <div className="tab-bar glass-panel">
      <div className="tab-list">
        {projects.map((project: Project) => (
          <div
            key={project.id}
            className={`tab ${project.id === activeProjectId ? 'active' : ''}`}
            onClick={() => setActiveProject(project.id)}
          >
            <span className="tab-name">{project.name}</span>
            <button
              className="tab-close"
              onClick={(e) => {
                e.stopPropagation();
                deleteProject(project.id);
              }}
              aria-label={`Close ${project.name}`}
            >
              &times;
            </button>
          </div>
        ))}
      </div>
      <button className="btn-icon tab-add" onClick={handleNewProject} aria-label="New project">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </button>
    </div>
  );
}
