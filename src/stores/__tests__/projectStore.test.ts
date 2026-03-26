import { describe, it, expect, beforeEach, vi } from 'vitest';
import { useProjectStore } from '../projectStore';

vi.mock('../../services/db', () => ({
  dbService: {
    getAllProjects: vi.fn().mockResolvedValue([]),
    saveProject: vi.fn().mockResolvedValue(undefined),
    deleteProject: vi.fn().mockResolvedValue(undefined),
    saveVersion: vi.fn().mockResolvedValue(undefined),
    deleteVersions: vi.fn().mockResolvedValue(undefined),
  },
}));

describe('projectStore', () => {
  beforeEach(() => {
    useProjectStore.setState({
      projects: [],
      activeProjectId: null,
      loading: false,
    });
  });

  it('creates a project', async () => {
    const project = await useProjectStore.getState().createProject('Test Project');
    expect(project.name).toBe('Test Project');
    expect(useProjectStore.getState().projects).toHaveLength(1);
    expect(useProjectStore.getState().activeProjectId).toBe(project.id);
  });

  it('deletes a project', async () => {
    const project = await useProjectStore.getState().createProject('To Delete');
    await useProjectStore.getState().deleteProject(project.id);
    expect(useProjectStore.getState().projects).toHaveLength(0);
    expect(useProjectStore.getState().activeProjectId).toBeNull();
  });

  it('adds version and navigates timeline', async () => {
    const project = await useProjectStore.getState().createProject('With Versions');
    const version = {
      id: 'v1',
      imageData: 'base64',
      prompt: 'test',
      referenceImages: [],
      thumbnail: 'thumb',
      timestamp: new Date().toISOString(),
    };

    await useProjectStore.getState().addVersion(project.id, version);
    const updated = useProjectStore.getState().projects[0];
    expect(updated.versions).toHaveLength(1);
    expect(updated.currentVersionIndex).toBe(0);
  });

  it('goToVersion updates currentVersionIndex', async () => {
    const project = await useProjectStore.getState().createProject('Nav Test');
    const v1 = {
      id: 'v1',
      imageData: 'img1',
      prompt: 'first',
      referenceImages: [],
      thumbnail: 't1',
      timestamp: new Date().toISOString(),
    };
    const v2 = {
      id: 'v2',
      imageData: 'img2',
      prompt: 'second',
      referenceImages: [],
      thumbnail: 't2',
      timestamp: new Date().toISOString(),
    };

    await useProjectStore.getState().addVersion(project.id, v1);
    await useProjectStore.getState().addVersion(project.id, v2);

    useProjectStore.getState().goToVersion(project.id, 0);
    expect(useProjectStore.getState().projects[0].currentVersionIndex).toBe(0);
  });

  it('truncates future versions when adding after going back', async () => {
    const project = await useProjectStore.getState().createProject('Truncate Test');
    const v1 = {
      id: 'v1',
      imageData: 'img1',
      prompt: 'first',
      referenceImages: [],
      thumbnail: 't1',
      timestamp: new Date().toISOString(),
    };
    const v2 = {
      id: 'v2',
      imageData: 'img2',
      prompt: 'second',
      referenceImages: [],
      thumbnail: 't2',
      timestamp: new Date().toISOString(),
    };
    const v3 = {
      id: 'v3',
      imageData: 'img3',
      prompt: 'branch',
      referenceImages: [],
      thumbnail: 't3',
      timestamp: new Date().toISOString(),
    };

    await useProjectStore.getState().addVersion(project.id, v1);
    await useProjectStore.getState().addVersion(project.id, v2);

    // Go back to v1
    useProjectStore.getState().goToVersion(project.id, 0);

    // Add v3 — should truncate v2
    await useProjectStore.getState().addVersion(project.id, v3);
    const updated = useProjectStore.getState().projects[0];
    expect(updated.versions).toHaveLength(2);
    expect(updated.versions[1].id).toBe('v3');
  });
});
