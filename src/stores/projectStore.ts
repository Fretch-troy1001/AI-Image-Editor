import { create } from 'zustand';
import type { Project, Version } from '../types';
import { dbService } from '../services/db';

interface ProjectStore {
  projects: Project[];
  activeProjectId: string | null;
  loading: boolean;

  loadProjects: () => Promise<void>;
  createProject: (name: string) => Promise<Project>;
  deleteProject: (id: string) => Promise<void>;
  setActiveProject: (id: string) => void;

  addVersion: (projectId: string, version: Version) => Promise<void>;
  goToVersion: (projectId: string, index: number) => void;

  getActiveProject: () => Project | undefined;
}

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

export const useProjectStore = create<ProjectStore>((set, get) => ({
  projects: [],
  activeProjectId: null,
  loading: false,

  loadProjects: async () => {
    set({ loading: true });
    const projects = await dbService.getAllProjects();
    set({ projects, loading: false });
  },

  createProject: async (name) => {
    const project: Project = {
      id: generateId(),
      name,
      versions: [],
      currentVersionIndex: -1,
      createdAt: new Date().toISOString(),
    };
    await dbService.saveProject(project);
    set((state) => ({
      projects: [...state.projects, project],
      activeProjectId: project.id,
    }));
    return project;
  },

  deleteProject: async (id) => {
    const project = get().projects.find((p) => p.id === id);
    if (project) {
      const versionIds = project.versions.map((v) => v.id);
      if (versionIds.length > 0) {
        await dbService.deleteVersions(versionIds);
      }
      await dbService.deleteProject(id);
    }
    set((state) => ({
      projects: state.projects.filter((p) => p.id !== id),
      activeProjectId:
        state.activeProjectId === id ? null : state.activeProjectId,
    }));
  },

  setActiveProject: (id) => set({ activeProjectId: id }),

  addVersion: async (projectId, version) => {
    set((state) => {
      const projects = state.projects.map((p) => {
        if (p.id !== projectId) return p;
        // Truncate future versions if user went back in timeline
        const versions = p.versions.slice(0, p.currentVersionIndex + 1);
        versions.push(version);
        return {
          ...p,
          versions,
          currentVersionIndex: versions.length - 1,
        };
      });
      return { projects };
    });

    const project = get().projects.find((p) => p.id === projectId);
    if (project) {
      await dbService.saveProject(project);
      await dbService.saveVersion(version);
    }
  },

  goToVersion: (projectId, index) => {
    set((state) => ({
      projects: state.projects.map((p) =>
        p.id === projectId ? { ...p, currentVersionIndex: index } : p,
      ),
    }));
    const project = get().projects.find((p) => p.id === projectId);
    if (project) {
      dbService.saveProject(project);
    }
  },

  getActiveProject: () => {
    const { projects, activeProjectId } = get();
    return projects.find((p) => p.id === activeProjectId);
  },
}));
