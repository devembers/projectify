import { beforeEach, expect, it, vi } from 'vitest';
import { createProject } from '../helpers/projectFactory.js';
import { copyPath, openInTerminal, revealInFileExplorer } from '../../../src/commands/projectActions.js';

const mock = vi.hoisted(() => ({
  copy: vi.fn(),
  execute: vi.fn(),
  show: vi.fn(),
  terminal: vi.fn(),
}));
vi.mock('vscode', () => ({
  commands: { executeCommand: mock.execute },
  window: { createTerminal: mock.terminal, showInformationMessage: vi.fn() },
  env: { clipboard: { writeText: mock.copy } },
  Uri: { file: (path: string) => ({ scheme: 'file', path }) },
}));

beforeEach(() => {
  vi.clearAllMocks();
  mock.terminal.mockReturnValue({ show: mock.show });
});

it('copies the SSH location without allowing local actions on the remote path', async () => {
  const project = createProject({ remoteHost: 'build', rootPath: '/srv/work' });
  await copyPath(project);
  openInTerminal(project);
  await revealInFileExplorer(project);
  expect(mock.copy).toHaveBeenCalledWith('build:/srv/work');
  expect(mock.terminal).not.toHaveBeenCalled();
  expect(mock.execute).not.toHaveBeenCalled();
});

it('uses the configured shell and environment for a local project', async () => {
  const project = createProject({
    rootPath: '/work',
    terminalProfile: '/bin/sh',
    envVars: { MODE: 'dev' },
  });
  await copyPath(project);
  openInTerminal(project);
  await revealInFileExplorer(project);
  expect(mock.copy).toHaveBeenCalledWith('/work');
  expect(mock.terminal).toHaveBeenCalledWith({
    name: project.name,
    cwd: '/work',
    shellPath: '/bin/sh',
    env: { MODE: 'dev' },
  });
  expect(mock.show).toHaveBeenCalledOnce();
  expect(mock.execute).toHaveBeenCalledWith('revealFileInOS', { scheme: 'file', path: '/work' });
});
