import * as vscode from 'vscode';
import type { Location } from '../shared/location.js';

export function currentLocation(): Location | undefined {
  const uri = vscode.workspace.workspaceFolders?.[0]?.uri;
  if (!uri) return;
  if (uri.scheme === 'file') return { rootPath: uri.fsPath };
  if (uri.scheme === 'vscode-remote' && uri.authority.startsWith('ssh-remote+')) {
    return { rootPath: uri.path, remoteHost: uri.authority.slice('ssh-remote+'.length) };
  }
}

export function folderUri({ rootPath, remoteHost }: Location): vscode.Uri {
  return remoteHost
    ? vscode.Uri.from({ scheme: 'vscode-remote', authority: `ssh-remote+${remoteHost}`, path: rootPath })
    : vscode.Uri.file(rootPath);
}
