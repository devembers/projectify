import { beforeEach, expect, it, vi } from 'vitest';
import { createProject } from '../helpers/projectFactory.js';
import { openProject, openProjectInNewWindow } from '../../../src/commands/openProject.js';
import type { ProjectStore } from '../../../src/core/ProjectStore.js';

const mock = vi.hoisted(() => ({ open: vi.fn(), get: vi.fn(), pick: vi.fn(), markOpened: vi.fn() }));
vi.mock('vscode', () => ({
  workspace: { getConfiguration: () => ({ get: mock.get }) },
  commands: { executeCommand: mock.open },
  window: { showQuickPick: mock.pick },
  Uri: { from: (uri: unknown) => uri, file: (path: string) => ({ scheme: 'file', path }) },
}));
const store = { markOpened: mock.markOpened } as unknown as ProjectStore;

beforeEach(() => vi.clearAllMocks());

it('opens the SSH alias and keeps path punctuation out of the URI authority', async () => {
  const p = createProject({ remoteHost: 'staging', rootPath: '/srv/test #1?' });
  mock.get.mockReturnValue('newWindow');
  await openProject(p, store);
  expect(mock.open).toHaveBeenCalledWith(
    'vscode.openFolder',
    { scheme: 'vscode-remote', authority: 'ssh-remote+staging', path: p.rootPath },
    true,
  );
  expect(mock.markOpened).toHaveBeenCalledWith(p.rootPath, 'staging');
});

it('respects cancelling the window prompt and honors a forced new window', async () => {
  const p = createProject();
  mock.get.mockReturnValue('ask');
  mock.pick.mockResolvedValue(undefined);
  await openProject(p, store);
  expect(mock.open).not.toHaveBeenCalled();
  expect(mock.markOpened).not.toHaveBeenCalled();
  await openProjectInNewWindow(p, store);
  expect(mock.pick).toHaveBeenCalledTimes(1);
  expect(mock.open).toHaveBeenCalledWith(
    'vscode.openFolder',
    { scheme: 'file', path: p.rootPath },
    true,
  );
});
