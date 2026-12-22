import * as vscode from 'vscode';
import * as crypto from 'crypto';
import { Project, Tag, StorageData } from '../types.js';
import { JsonStorage } from '../storage/JsonStorage.js';
import { log } from '../utils/logger.js';
import { locationKey } from '../shared/location.js';
import { getFolderName } from '../utils/fs.js';

export class ProjectStore {
  private storage: JsonStorage;
  private projects: Map<string, Project> = new Map();
  private tags: Tag[] = [];
  private removedHosts = new Set<string>();
  private remotePaths: Record<string, string> = {};

  private readonly _onDidChange = new vscode.EventEmitter<void>();
  readonly onDidChange = this._onDidChange.event;

  private readonly _onDidChangeTags = new vscode.EventEmitter<void>();
  readonly onDidChangeTags = this._onDidChangeTags.event;

  private readonly _onDidChangeRemote = new vscode.EventEmitter<void>();
  readonly onDidChangeRemote = this._onDidChangeRemote.event;

  constructor(storage: JsonStorage) {
    this.storage = storage;
  }

  getStorageFilePath(): string {
    return this.storage.getFilePath();
  }

  async load(): Promise<void> {
    const data = await this.storage.load();
    this.projects.clear();
    for (const p of data.projects) {
      this.projects.set(p.id, p);
    }
    this.tags = data.tags;
    this.remotePaths = Object.assign(Object.create(null), data.remote);
    this.removedHosts = new Set(data.removedHosts);
    this._onDidChangeRemote.fire();
    log(`Store loaded: ${this.projects.size} projects, ${this.tags.length} tags`);
    this._onDidChange.fire();
    this._onDidChangeTags.fire();
  }

  private async persist(): Promise<void> {
    const data: StorageData = {
      version: 1,
      projects: this.getAllProjects(),
      tags: this.tags,
      remote: this.remotePaths,
      removedHosts: this.getRemovedHosts(),
    };
    try {
      await this.storage.save(data);
    } catch (error) {
      // Never show a failed edit as saved.
      await this.load();
      throw error;
    }
  }

  getAllProjects(): Project[] {
    return Array.from(this.projects.values());
  }

  getProject(id: string): Project | undefined {
    return this.projects.get(id);
  }

  getProjectByPath(rootPath: string, remoteHost?: string): Project | undefined {
    const key = locationKey({ rootPath, remoteHost });
    for (const project of this.projects.values()) {
      if (locationKey(project) === key) return project;
    }
    return undefined;
  }

  async addProject(
    rootPath: string,
    name?: string,
    remoteHost?: string,
    group?: string,
  ): Promise<Project> {
    const existing = this.getProjectByPath(rootPath, remoteHost);
    if (existing) {
      this._onDidChange.fire();
      return existing;
    }

    const project: Project = {
      id: crypto.randomUUID(),
      name: name || getFolderName(rootPath) || remoteHost || rootPath,
      remoteHost,
      group,
      rootPath,
      tags: [],
      isFavorite: false,
      lastOpenedAt: null,
      addedAt: Date.now(),
      isAvailable: true,
    };

    this.projects.set(project.id, project);
    await this.persist();
    this._onDidChange.fire();
    log(`Added project: ${project.name} (${rootPath})`);
    return project;
  }

  async removeProject(id: string): Promise<boolean> {
    const removed = this.projects.delete(id);
    if (removed) {
      await this.persist();
      this._onDidChange.fire();
    }
    return removed;
  }

  async updateProject(id: string, updates: Partial<Project>): Promise<Project | undefined> {
    const project = this.projects.get(id);
    if (!project) {
      return undefined;
    }

    const next = { ...project, ...updates };
    if (
      locationKey(project) !== locationKey(next) &&
      this.getProjectByPath(next.rootPath, next.remoteHost)
    ) {
      throw new Error('A project already exists at this location.');
    }
    Object.assign(project, updates);
    await this.persist();
    this._onDidChange.fire();
    return project;
  }

  async markOpened(rootPath: string, remoteHost?: string): Promise<void> {
    const project = this.getProjectByPath(rootPath, remoteHost);
    if (project) {
      project.lastOpenedAt = Date.now();
      await this.persist();
      this._onDidChange.fire();
    }
  }

  async toggleFavorite(id: string): Promise<boolean | undefined> {
    const project = this.projects.get(id);
    if (!project) {
      return undefined;
    }
    project.isFavorite = !project.isFavorite;
    await this.persist();
    this._onDidChange.fire();
    return project.isFavorite;
  }

  async renameGroup(oldPath: string, newName: string): Promise<void> {
    const prefix = oldPath.slice(0, oldPath.lastIndexOf('/') + 1);
    if (!newName.trim() || newName.includes('/'))
      throw new Error('Enter one group name without a slash.');
    let changed = false;
    for (const project of this.projects.values()) {
      if (project.group === oldPath || project.group?.startsWith(oldPath + '/')) {
        project.group = prefix + newName.trim() + project.group.slice(oldPath.length);
        changed = true;
      }
    }
    if (changed) {
      await this.persist();
      this._onDidChange.fire();
    }
  }

  async setProjectTags(id: string, tags: string[]): Promise<void> {
    const project = this.projects.get(id);
    if (project) {
      project.tags = tags;
      await this.persist();
      this._onDidChange.fire();
    }
  }

  // Tag management
  getTags(): Tag[] {
    return [...this.tags].sort((a, b) => a.name.localeCompare(b.name));
  }

  async addTag(name: string, color?: string): Promise<Tag> {
    const existing = this.tags.find((t) => t.name === name);
    if (existing) {
      return existing;
    }
    const tag: Tag = { name, color };
    this.tags.push(tag);
    await this.persist();
    this._onDidChangeTags.fire();
    return tag;
  }

  async removeTag(name: string): Promise<void> {
    this.tags = this.tags.filter((t) => t.name !== name);
    // Remove tag from all projects
    for (const project of this.projects.values()) {
      project.tags = project.tags.filter((t) => t !== name);
    }
    await this.persist();
    this._onDidChangeTags.fire();
    this._onDidChange.fire();
  }

  async updateTagColor(name: string, color: string): Promise<void> {
    const tag = this.tags.find((t) => t.name === name);
    if (tag) {
      tag.color = color;
      await this.persist();
      this._onDidChangeTags.fire();
    }
  }

  async renameTag(oldName: string, newName: string): Promise<void> {
    const tag = this.tags.find((t) => t.name === oldName);
    if (tag && newName.trim() && !this.tags.some((t) => t.name === newName)) {
      tag.name = newName;
      for (const project of this.projects.values()) {
        project.tags = project.tags.map((t) => (t === oldName ? newName : t));
      }
      await this.persist();
      this._onDidChangeTags.fire();
      this._onDidChange.fire();
    }
  }

  async setAvailability(id: string, available: boolean): Promise<void> {
    const project = this.projects.get(id);
    if (project && project.isAvailable !== available) {
      project.isAvailable = available;
      await this.persist();
      this._onDidChange.fire();
    }
  }

  getRemovedHosts(): string[] {
    return Array.from(this.removedHosts);
  }

  async setHostsRemoved(aliases: string[], removed: boolean): Promise<void> {
    for (const alias of aliases) {
      if (removed) this.removedHosts.add(alias);
      else this.removedHosts.delete(alias);
    }
    await this.persist();
    this._onDidChangeRemote.fire();
  }

  // Remote path management
  getRemotePaths(): Record<string, string> {
    return { ...this.remotePaths };
  }

  getRemotePath(alias: string): string | undefined {
    return this.remotePaths[alias];
  }

  async setRemotePath(alias: string, path: string): Promise<void> {
    if (path) {
      this.remotePaths[alias] = path;
    } else {
      delete this.remotePaths[alias];
    }
    await this.persist();
    this._onDidChangeRemote.fire();
  }

  dispose(): void {
    this._onDidChange.dispose();
    this._onDidChangeTags.dispose();
    this._onDidChangeRemote.dispose();
  }
}
