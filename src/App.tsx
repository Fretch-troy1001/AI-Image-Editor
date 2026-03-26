import { useEffect } from 'react';
import { Toaster } from 'react-hot-toast';
import { TabBar } from './components/TabBar';
import { Toolbar } from './components/Toolbar';
import { Canvas } from './components/Canvas';
import { PromptBar } from './components/PromptBar';
import { VersionTimeline } from './components/VersionTimeline';
import { useProjectStore } from './stores/projectStore';
import './App.css';

export function App() {
  const { loadProjects, projects, activeProjectId } = useProjectStore();

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  return (
    <>
      <Toaster
        position="top-right"
        toastOptions={{ className: 'toast-custom', duration: 3000 }}
      />
      <TabBar />
      <div className="workspace">
        {activeProjectId ? (
          <>
            <Toolbar />
            <Canvas />
            <VersionTimeline />
          </>
        ) : (
          <div className="empty-state">
            <h2>AI Image Editor</h2>
            <p>Create a new project to get started</p>
            <button
              className="btn-primary"
              onClick={() => useProjectStore.getState().createProject(`Project ${projects.length + 1}`)}
            >
              New Project
            </button>
          </div>
        )}
      </div>
      {activeProjectId && <PromptBar />}
    </>
  );
}

export default App;
