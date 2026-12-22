import * as vscode from 'vscode';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { ProjectStore } from '../core/ProjectStore.js';
import { WindowTracker } from '../core/WindowTracker.js';
import { SSHConfigParser } from '../core/SSHConfigParser.js';
import { VIEWS } from '../constants.js';
import { copyPath, openInTerminal, revealInFileExplorer } from '../commands/projectActions.js';
import { openProject, openProjectInNewWindow } from '../commands/openProject.js';
import { currentLocation, folderUri } from '../utils/workspace.js';
import { expandHome } from '../utils/fs.js';
import { locationKey, remotePath, validHost } from '../shared/location.js';
import { logError } from '../utils/logger.js';
import type { HostToWebviewMessage, WebviewToHostMessage, WebViewConfig } from '../shared/protocol.js';
import type { Project } from '../types.js';

export class ProjectWebViewProvider implements vscode.WebviewViewProvider {
  public static readonly viewId = VIEWS.webview;

  private webviewView?: vscode.WebviewView;
  private disposables: vscode.Disposable[] = [];

  constructor(
    private readonly extensionUri: vscode.Uri,
    private readonly store: ProjectStore,
    private readonly windowTracker: WindowTracker,
    private readonly sshParser: SSHConfigParser,
  ) {}

  public setCompact(compact: boolean): void {
    this.postMessage({ type: 'action:setCompact', compact });
  }

  public collapseGroups(collapsed: boolean): void {
    this.postMessage({ type: 'action:collapseGroups', collapsed });
  }

  private pendingAdd = false;
  private ready = false;

  public async showAddPanel(): Promise<void> {
    this.pendingAdd = true;
    await vscode.commands.executeCommand(`${VIEWS.webview}.focus`);
    this.showPendingPanel();
  }

  private showPendingPanel(): void {
    if (!this.ready || !this.pendingAdd) return;
    this.pendingAdd = false;
    this.postMessage({ type: 'action:showAddPanel' });
  }

  resolveWebviewView(
    webviewView: vscode.WebviewView,
    _context: vscode.WebviewViewResolveContext,
    _token: vscode.CancellationToken,
  ): void {
    this.webviewView = webviewView;

    webviewView.webview.options = {
      enableScripts: true,
      localResourceRoots: [vscode.Uri.joinPath(this.extensionUri, 'dist')],
    };

    webviewView.webview.html = this.getHtml(webviewView.webview);

    // Listen for messages from webview
    this.disposables.push(
      webviewView.webview.onDidReceiveMessage((msg: WebviewToHostMessage) => {
        this.handleMessage(msg).catch((err) => {
          logError('handleMessage failed', err);
          void vscode.window.showErrorMessage(
            `Projectify: ${err instanceof Error ? err.message : 'Action failed'}`,
          );
        });
      }),
    );

    // Push state when store changes
    this.disposables.push(
      this.store.onDidChange(() => this.pushProjects()),
      this.store.onDidChangeTags(() => this.pushTags()),
      this.store.onDidChangeRemote(() => this.pushRemotePaths()),
      this.windowTracker.onDidChange(() => this.pushActiveProjects()),
      this.sshParser.onDidChange(() => this.pushSshHosts()),
      vscode.workspace.onDidChangeConfiguration((e) => {
        if (
          [
            'projectify.sortBy',
            'window.density.layout',
            'workbench.experimental.modernUI',
            'workbench.experimental.modernUIUppercaseViewHeaders',
          ].some((key) => e.affectsConfiguration(key))
        ) {
          this.pushConfig();
        }
      }),
    );

    webviewView.onDidDispose(() => {
      for (const d of this.disposables) {
        d.dispose();
      }
      this.disposables = [];
      this.ready = false;
      this.webviewView = undefined;
    });
  }

  // ── Message handling ──

  private async handleMessage(msg: WebviewToHostMessage): Promise<void> {
    switch (msg.type) {
      case 'action:ready':
        await this.sendInitState();
        this.ready = true;
        this.showPendingPanel();
        break;

      case 'action:openProject': {
        const project = this.store.getProject(msg.projectId);
        if (project) {
          if (msg.newWindow) await openProjectInNewWindow(project, this.store);
          else await openProject(project, this.store);
        }
        break;
      }

      case 'action:toggleFavorite':
        await this.store.toggleFavorite(msg.projectId);
        break;

      case 'action:editProject':
        await this.store.updateProject(msg.projectId, { name: msg.newName });
        break;

      case 'action:removeProject':
        await this.store.removeProject(msg.projectId);
        break;

      case 'action:copyPath':
      case 'action:openInTerminal':
      case 'action:revealInExplorer': {
        const project = this.store.getProject(msg.projectId);
        if (!project) break;
        if (msg.type === 'action:copyPath') await copyPath(project);
        else if (msg.type === 'action:openInTerminal') openInTerminal(project);
        else await revealInFileExplorer(project);
        break;
      }

      case 'action:assignTags':
        await this.store.setProjectTags(msg.projectId, msg.tags);
        break;

      case 'action:createTag':
        await this.store.addTag(msg.name, msg.color);
        break;

      case 'action:renameTag':
        await this.store.renameTag(msg.oldName, msg.newName);
        break;

      case 'action:deleteTag':
        await this.store.removeTag(msg.name);
        break;

      case 'action:updateTagColor':
        await this.store.updateTagColor(msg.name, msg.color);
        break;

      case 'state:toolbar':
        await Promise.all([
          vscode.commands.executeCommand('setContext', 'projectify.screen', msg.screen),
          vscode.commands.executeCommand('setContext', 'projectify.rows', msg.rows),
          vscode.commands.executeCommand('setContext', 'projectify.groups', msg.groups),
        ]);
        break;

      case 'action:setProjectIcon':
        await this.store.updateProject(msg.projectId, {
          customIcon: msg.icon ?? undefined,
          emoji: undefined,
        });
        break;

      case 'action:addLocalProject':
      case 'action:addSshProject': {
        const local = msg.type === 'action:addLocalProject';
        const rootPath = local ? path.normalize(expandHome(msg.path)) : msg.remotePath;
        const host = local ? undefined : msg.host;
        if (!local && (!validHost(msg.host) || !rootPath.startsWith('/'))) {
          throw new Error('Enter an SSH host and an absolute remote path.');
        }
        if (this.store.getProjectByPath(rootPath, host)) {
          throw new Error('A project already exists at this location.');
        }
        const project = await this.store.addProject(rootPath, msg.name, host, msg.group);
        if (local) await this.refreshAvailability(project);
        break;
      }

      case 'action:browseLocalFolder': {
        const defaultUri = vscode.Uri.file(os.homedir());
        const uris = await vscode.window.showOpenDialog({
          defaultUri,
          canSelectFolders: true,
          canSelectFiles: false,
          canSelectMany: false,
          openLabel: 'Select Folder',
        });
        if (uris && uris.length > 0) {
          this.postMessage({
            type: 'state:browsedPath',
            path: uris[0].fsPath,
          });
        }
        break;
      }

      case 'action:renameGroup':
        await this.store.renameGroup(msg.oldPath, msg.newName);
        break;

      case 'action:setHostsRemoved':
        await this.store.setHostsRemoved(msg.aliases, msg.removed);
        break;

      case 'action:editSshConfig': {
        const uri = vscode.Uri.file(this.sshParser.configPath);
        const document = await vscode.workspace.openTextDocument(
          fs.existsSync(uri.fsPath) ? uri : uri.with({ scheme: 'untitled' }),
        );
        await vscode.window.showTextDocument(document);
        break;
      }

      case 'action:connectRemoteHost': {
        const hosts = await this.sshParser.getHosts();
        const host = hosts.find((h) => h.host === msg.host);
        if (!host || this.store.getRemovedHosts().includes(msg.host)) return;
        const rootPath = this.store.getRemotePath(msg.host) || remotePath(host.user);
        const uri = folderUri({ remoteHost: msg.host, rootPath });
        await vscode.commands.executeCommand('vscode.openFolder', uri, { forceNewWindow: true });
        break;
      }

      case 'action:setRemotePath': {
        await this.store.setRemotePath(msg.host, msg.path);
        break;
      }

      case 'action:updateProjectConfig': {
        const { customIcon, emoji, remoteHost, group, terminalProfile, envVars, ...rest } = msg.updates;
        const updates: Partial<Project> = { ...rest };
        if (customIcon !== undefined) updates.customIcon = customIcon ?? undefined;
        if (emoji !== undefined) updates.emoji = emoji ?? undefined;
        if (remoteHost !== undefined) updates.remoteHost = remoteHost ?? undefined;
        if (group !== undefined) updates.group = group ?? undefined;
        if (terminalProfile !== undefined) updates.terminalProfile = terminalProfile ?? undefined;
        if (envVars !== undefined) updates.envVars = envVars ?? undefined;
        const current = this.store.getProject(msg.projectId);
        if (updates.rootPath && !(remoteHost === undefined ? current?.remoteHost : remoteHost)) {
          updates.rootPath = path.normalize(expandHome(updates.rootPath));
        }
        const project = await this.store.updateProject(msg.projectId, updates);
        if (project && (updates.rootPath || remoteHost !== undefined))
          await this.refreshAvailability(project);
        break;
      }

      case 'action:completePath': {
        const suggestions = await this.completePath(msg.input);
        this.postMessage({
          type: 'state:pathCompletions',
          suggestions,
          requestId: msg.requestId,
        });
        break;
      }
    }
  }

  private async refreshAvailability(project: Project): Promise<void> {
    const available = project.remoteHost
      ? true
      : await fs.promises.stat(project.rootPath).then(
          (stat) => stat.isDirectory(),
          () => false,
        );
    await this.store.setAvailability(project.id, available);
  }

  private async completePath(input: string): Promise<string[]> {
    try {
      if (!input) return [];

      // Expand ~ to home directory
      let expanded = input;
      if (expanded === '~' || expanded.startsWith('~/')) {
        expanded = os.homedir() + expanded.slice(1);
      }

      // Split into parent directory and query fragment
      let parentDir: string;
      let query: string;
      if (expanded.endsWith('/') || expanded.endsWith(path.sep)) {
        parentDir = expanded;
        query = '';
      } else {
        parentDir = path.dirname(expanded);
        query = path.basename(expanded).toLowerCase();
      }

      const entries = await fs.promises.readdir(parentDir, { withFileTypes: true });
      const dirs = entries.filter((e) => {
        if (!e.isDirectory()) return false;
        // Hide dotfiles unless query starts with '.'
        if (e.name.startsWith('.') && !query.startsWith('.')) return false;
        return true;
      });

      // Fuzzy match and sort: prefix matches first, then includes
      const matched = query ? dirs.filter((d) => d.name.toLowerCase().includes(query)) : dirs;

      matched.sort((a, b) => {
        if (query) {
          const aPrefix = a.name.toLowerCase().startsWith(query);
          const bPrefix = b.name.toLowerCase().startsWith(query);
          if (aPrefix && !bPrefix) return -1;
          if (!aPrefix && bPrefix) return 1;
        }
        return a.name.localeCompare(b.name);
      });

      // Return top 5 as full paths with trailing separator
      const parentNorm = parentDir.endsWith('/') ? parentDir : parentDir + '/';
      return matched.slice(0, 5).map((d) => parentNorm + d.name + '/');
    } catch {
      return [];
    }
  }

  // ── State pushing ──

  private async sendInitState(): Promise<void> {
    let activeProjectPaths: string[] = [];
    let sshHosts: import('../types.js').SSHHost[] = [];
    try {
      activeProjectPaths = await this.windowTracker.getActiveProjectPaths();
    } catch (err) {
      logError('Failed to get active project paths', err);
    }
    try {
      sshHosts = await this.sshParser.getHosts();
    } catch (err) {
      logError('Failed to get SSH hosts', err);
    }
    this.postMessage({
      type: 'state:init',
      projects: this.store.getAllProjects(),
      tags: this.store.getTags(),
      config: this.getConfig(),
      currentProjectPath: this.getCurrentProjectPath(),
      activeProjectPaths,
      sshHosts,
      remotePaths: this.store.getRemotePaths(),
      removedHosts: this.store.getRemovedHosts(),
    });
  }

  private pushProjects(): void {
    this.postMessage({
      type: 'state:projects',
      projects: this.store.getAllProjects(),
      currentProjectPath: this.getCurrentProjectPath(),
    });
  }

  private pushTags(): void {
    this.postMessage({
      type: 'state:tags',
      tags: this.store.getTags(),
    });
  }

  private pushConfig(): void {
    this.postMessage({
      type: 'state:config',
      config: this.getConfig(),
    });
  }

  private async pushActiveProjects(): Promise<void> {
    const activeProjectPaths = await this.windowTracker.getActiveProjectPaths();
    this.postMessage({
      type: 'state:activeProjects',
      activeProjectPaths,
    });
  }

  private async pushSshHosts(): Promise<void> {
    const hosts = await this.sshParser.getHosts();
    this.postMessage({
      type: 'state:sshHosts',
      hosts,
    });
  }

  private pushRemotePaths(): void {
    this.postMessage({
      type: 'state:remotePaths',
      remotePaths: this.store.getRemotePaths(),
      removedHosts: this.store.getRemovedHosts(),
    });
  }

  private postMessage(msg: HostToWebviewMessage): void {
    this.webviewView?.webview.postMessage(msg);
  }

  // ── Helpers ──

  private getConfig(): WebViewConfig {
    const config = vscode.workspace.getConfiguration();
    const modern = config.get('workbench.experimental.modernUI', true);
    return {
      sortBy: config.get('projectify.sortBy', 'name'),
      modern,
      dense: config.get<string>('window.density.layout') === 'compact',
      uppercaseHeaders:
        !modern || config.get('workbench.experimental.modernUIUppercaseViewHeaders', false),
    };
  }

  private getCurrentProjectPath(): string | null {
    const location = currentLocation();
    return location ? locationKey(location) : null;
  }

  // ── HTML shell ──

  private getHtml(webview: vscode.Webview): string {
    const scriptUri = webview.asWebviewUri(vscode.Uri.joinPath(this.extensionUri, 'dist', 'webview.js'));
    const styleUri = webview.asWebviewUri(vscode.Uri.joinPath(this.extensionUri, 'dist', 'webview.css'));
    const nonce = getNonce();

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="Content-Security-Policy"
    content="default-src 'none'; style-src ${webview.cspSource} 'unsafe-inline'; font-src ${webview.cspSource}; img-src data:; script-src 'nonce-${nonce}';">
  <link rel="stylesheet" href="${styleUri}">
  <title>Projectify</title>
</head>
<body>
  <div id="root"><p style="padding:20px;color:var(--vscode-foreground);">Loading Projectify…</p></div>
  <script nonce="${nonce}" src="${scriptUri}"></script>
</body>
</html>`;
  }
}

function getNonce(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let nonce = '';
  for (let i = 0; i < 32; i++) {
    nonce += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return nonce;
}
