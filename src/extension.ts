import * as vscode from 'vscode';
import * as fs from 'fs';
import { JsonStorage } from './storage/JsonStorage.js';
import { ProjectStore } from './core/ProjectStore.js';
import { WindowTracker } from './core/WindowTracker.js';
import { SSHConfigParser } from './core/SSHConfigParser.js';
import { ProjectWebViewProvider } from './views/ProjectWebViewProvider.js';
import { StatusBarManager } from './statusbar/StatusBarManager.js';
import { registerCommands } from './commands/index.js';
import { currentLocation } from './utils/workspace.js';
import { locationKey } from './shared/location.js';
import { VIEWS } from './constants.js';
import { initLogger, log, logError, disposeLogger } from './utils/logger.js';

let store: ProjectStore | undefined;
let statusBarManager: StatusBarManager | undefined;
let windowTracker: WindowTracker | undefined;
let sshParser: SSHConfigParser | undefined;

export async function activate(context: vscode.ExtensionContext): Promise<void> {
  const outputChannel = initLogger();
  context.subscriptions.push(outputChannel);

  log('Projectify activating...');

  try {
    // Initialize storage
    const storage = new JsonStorage(context.globalStorageUri);
    store = new ProjectStore(storage);

    // Load cached data immediately (fast startup)
    await store.load();

    // Initialize window tracker
    windowTracker = new WindowTracker(context.globalStorageUri);
    windowTracker.startWatching();
    context.subscriptions.push(windowTracker);

    // Register current window's project
    const location = currentLocation();
    await windowTracker.register(location ? locationKey(location) : null);

    // Initialize SSH config parser
    sshParser = new SSHConfigParser();
    sshParser.startWatching();
    context.subscriptions.push(sshParser);

    // Initialize webview
    const webviewProvider = new ProjectWebViewProvider(
      context.extensionUri,
      store,
      windowTracker,
      sshParser,
    );
    context.subscriptions.push(
      vscode.window.registerWebviewViewProvider(VIEWS.webview, webviewProvider, {
        webviewOptions: { retainContextWhenHidden: true },
      }),
    );

    // Initialize status bar
    statusBarManager = new StatusBarManager(store);
    context.subscriptions.push(statusBarManager);

    // Register all commands
    registerCommands(context, store, webviewProvider);

    if (storage.isReadable()) {
      await trackCurrentWorkspace(store);
    } else {
      void vscode.window.showErrorMessage(
        'Projectify could not read projects.json. Check the file before saving changes.',
      );
    }

    // Pick up changes from other VS Code windows before editing a stale copy.
    const storageFilePath = store.getStorageFilePath();
    context.subscriptions.push(
      vscode.window.onDidChangeWindowState(({ focused }) => {
        if (focused) void store?.load();
      }),
      vscode.workspace.onDidSaveTextDocument((doc) => {
        if (doc.uri.fsPath === storageFilePath) {
          void store?.load();
        }
      }),
    );

    // Check availability of existing projects
    void checkProjectAvailability(store).catch((err) => logError('Availability check failed', err));

    log('Projectify activated successfully');
  } catch (err) {
    logError('Failed to activate Projectify', err);
  }
}

export async function deactivate(): Promise<void> {
  log('Projectify deactivating...');
  await windowTracker?.unregister();
  store?.dispose();
  disposeLogger();
}

async function trackCurrentWorkspace(store: ProjectStore): Promise<void> {
  const location = currentLocation();
  if (!location) return;
  const { rootPath, remoteHost } = location;
  if (!store.getProjectByPath(rootPath, remoteHost)) {
    await store.addProject(rootPath, undefined, remoteHost);
  }
  await store.markOpened(rootPath, remoteHost);
}

async function checkProjectAvailability(store: ProjectStore): Promise<void> {
  const projects = store.getAllProjects();
  for (const project of projects) {
    // Skip remote projects — can't check availability from local
    if (project.remoteHost) {
      continue;
    }
    try {
      const stat = await fs.promises.stat(project.rootPath);
      if (!stat.isDirectory()) {
        await store.setAvailability(project.id, false);
      } else {
        await store.setAvailability(project.id, true);
      }
    } catch {
      await store.setAvailability(project.id, false);
    }
  }
}
