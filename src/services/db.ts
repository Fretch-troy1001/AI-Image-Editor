import { openDB, type IDBPDatabase } from 'idb';
import type { Project, Version } from '../types';

const DB_NAME = 'ai-image-editor';
const DB_VERSION = 1;

class DbService {
  private dbPromise: Promise<IDBPDatabase> | null = null;

  async getDb(): Promise<IDBPDatabase> {
    if (!this.dbPromise) {
      this.dbPromise = openDB(DB_NAME, DB_VERSION, {
        upgrade(db) {
          if (!db.objectStoreNames.contains('projects')) {
            db.createObjectStore('projects', { keyPath: 'id' });
          }
          if (!db.objectStoreNames.contains('versions')) {
            db.createObjectStore('versions', { keyPath: 'id' });
          }
        },
      });
    }
    return this.dbPromise;
  }

  async saveProject(project: Project): Promise<void> {
    const db = await this.getDb();
    await db.put('projects', project);
  }

  async getProject(id: string): Promise<Project | undefined> {
    const db = await this.getDb();
    return db.get('projects', id);
  }

  async getAllProjects(): Promise<Project[]> {
    const db = await this.getDb();
    return db.getAll('projects');
  }

  async deleteProject(id: string): Promise<void> {
    const db = await this.getDb();
    await db.delete('projects', id);
  }

  async saveVersion(version: Version): Promise<void> {
    const db = await this.getDb();
    await db.put('versions', version);
  }

  async getVersion(id: string): Promise<Version | undefined> {
    const db = await this.getDb();
    return db.get('versions', id);
  }

  async deleteVersions(ids: string[]): Promise<void> {
    const db = await this.getDb();
    const tx = db.transaction('versions', 'readwrite');
    await Promise.all(ids.map(id => tx.store.delete(id)));
    await tx.done;
  }
}

export const dbService = new DbService();
