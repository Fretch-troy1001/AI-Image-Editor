import { describe, it, expect, beforeEach } from 'vitest';
import 'fake-indexeddb/auto';
import { dbService } from '../db';

describe('dbService', () => {
  beforeEach(async () => {
    const db = await dbService.getDb();
    const tx = db.transaction(['projects', 'versions'], 'readwrite');
    await tx.objectStore('projects').clear();
    await tx.objectStore('versions').clear();
    await tx.done;
  });

  it('saves and retrieves a project', async () => {
    const project = {
      id: 'p1', name: 'Test', versions: [],
      currentVersionIndex: -1, createdAt: '2026-03-26',
    };
    await dbService.saveProject(project);
    const result = await dbService.getProject('p1');
    expect(result).toEqual(project);
  });

  it('lists all projects', async () => {
    await dbService.saveProject({ id: 'p1', name: 'A', versions: [], currentVersionIndex: -1, createdAt: '2026-03-26' });
    await dbService.saveProject({ id: 'p2', name: 'B', versions: [], currentVersionIndex: -1, createdAt: '2026-03-26' });
    const all = await dbService.getAllProjects();
    expect(all).toHaveLength(2);
  });

  it('deletes a project', async () => {
    await dbService.saveProject({ id: 'p1', name: 'A', versions: [], currentVersionIndex: -1, createdAt: '2026-03-26' });
    await dbService.deleteProject('p1');
    const result = await dbService.getProject('p1');
    expect(result).toBeUndefined();
  });

  it('saves and retrieves a version', async () => {
    const version = {
      id: 'v1', imageData: 'base64data', prompt: 'test',
      referenceImages: [], thumbnail: 'thumb', timestamp: '2026-03-26',
    };
    await dbService.saveVersion(version);
    const result = await dbService.getVersion('v1');
    expect(result).toEqual(version);
  });

  it('deletes versions by IDs', async () => {
    await dbService.saveVersion({ id: 'v1', imageData: '', prompt: '', referenceImages: [], thumbnail: '', timestamp: '' });
    await dbService.saveVersion({ id: 'v2', imageData: '', prompt: '', referenceImages: [], thumbnail: '', timestamp: '' });
    await dbService.deleteVersions(['v1', 'v2']);
    expect(await dbService.getVersion('v1')).toBeUndefined();
    expect(await dbService.getVersion('v2')).toBeUndefined();
  });
});
