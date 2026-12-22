import * as vscode from 'vscode';
import type { Project } from '../types.js';
import { displayPath } from '../shared/location.js';

export async function copyPath(project: Project): Promise<void> {
  await vscode.env.clipboard.writeText(displayPath(project));
  void vscode.window.showInformationMessage('Path copied to clipboard');
}

export function openInTerminal(project: Project): void {
  if (project.remoteHost) return;
  vscode.window
    .createTerminal({
      name: project.name,
      cwd: project.rootPath,
      shellPath: project.terminalProfile,
      env: project.envVars,
    })
    .show();
}

export async function revealInFileExplorer(project: Project): Promise<void> {
  if (project.remoteHost) return;
  await vscode.commands.executeCommand('revealFileInOS', vscode.Uri.file(project.rootPath));
}
