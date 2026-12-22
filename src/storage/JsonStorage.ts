import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';
import { StorageData } from '../types.js';
import { STORAGE_FILE } from '../constants.js';
import { createEmptyStorage, parseStorage } from './StorageSchema.js';
import { log, logError } from '../utils/logger.js';

export class JsonStorage {
  private filePath: string;
  private data: StorageData;
  private pending = Promise.resolve();
  private readable = true;

  constructor(globalStorageUri: vscode.Uri) {
    this.filePath = path.join(globalStorageUri.fsPath, STORAGE_FILE);
    this.data = createEmptyStorage();
  }

  async load(): Promise<StorageData> {
    await this.pending;
    this.readable = true;
    try {
      const raw = await fs.promises.readFile(this.filePath, 'utf-8');
      const parsed = JSON.parse(raw);
      if (
        !parsed ||
        typeof parsed !== 'object' ||
        Array.isArray(parsed) ||
        ('projects' in parsed && !Array.isArray(parsed.projects)) ||
        ('tags' in parsed && !Array.isArray(parsed.tags))
      ) {
        throw new Error('Invalid projects.json format');
      }
      this.data = parseStorage(parsed);
      log(`Loaded ${this.data.projects.length} projects from storage`);
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === 'ENOENT') {
        log('No existing storage file, starting fresh');
        this.data = createEmptyStorage();
      } else {
        logError('Failed to load storage', err);
        this.readable = false;
      }
    }
    return this.data;
  }

  async save(data: StorageData): Promise<void> {
    if (!this.readable) throw new Error('Check projects.json before saving changes.');
    const snapshot = JSON.stringify(data, null, 2);
    // Serialize rapid edits and publish each complete file in a single rename.
    const write = this.pending.then(async () => {
      const temp = this.filePath + '.' + process.pid + '.tmp';
      await fs.promises.mkdir(path.dirname(this.filePath), { recursive: true });
      try {
        await fs.promises.writeFile(temp, snapshot, { encoding: 'utf-8', mode: 0o600 });
        await fs.promises.rename(temp, this.filePath);
        this.data = JSON.parse(snapshot);
      } catch (error) {
        await fs.promises.rm(temp, { force: true }).catch(() => {});
        throw error;
      }
    });
    this.pending = write.catch((err) => logError('Failed to save storage', err));
    await write;
  }

  isReadable(): boolean {
    return this.readable;
  }

  getFilePath(): string {
    return this.filePath;
  }

  getData(): StorageData {
    return this.data;
  }
}
