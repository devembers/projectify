// Exercise the bundled webview and extension host together in an isolated VS Code profile.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { downloadAndUnzipVSCode } from '@vscode/test-electron';
import { chromium } from 'playwright-core';

const executable =
  process.env.VSCODE_EXECUTABLE_PATH ??
  (await downloadAndUnzipVSCode({
    cachePath: join(tmpdir(), 'projectify-vscode'),
  }));
const root = await mkdtemp(join(tmpdir(), 'projectify-test-'));
const profile = join(root, 'profile');
const workspace = join(root, 'example');
const settings = join(profile, 'User');
const storage = join(settings, 'globalStorage', 'devembers.projectify', 'projects.json');
const ssh = join(root, '.ssh', 'config');
const config = 'Host staging stage\n  HostName staging.example.org\n  User dev\n  Port 2222\n';
const readStorage = async () => JSON.parse(await readFile(storage, 'utf8'));

async function waitFor(getValue, message) {
  for (let attempt = 0; attempt < 150; attempt++) {
    const value = await getValue();
    if (value) return value;
    await sleep(100);
  }
  throw new Error(message);
}

async function withSidebar(test) {
  const args = [
    '--disable-gpu',
    '--skip-welcome',
    '--skip-release-notes',
    '--disable-workspace-trust',
    '--remote-debugging-port=0',
    '--user-data-dir=' + profile,
    '--extensions-dir=' + join(root, 'extensions'),
    '--extensionDevelopmentPath=' + (process.env.PROJECTIFY_EXTENSION_PATH ?? process.cwd()),
    workspace,
  ];
  if (process.platform === 'linux' && process.env.WAYLAND_DISPLAY)
    args.unshift('--ozone-platform=wayland', '--enable-features=UseOzonePlatform');
  const code = spawn(executable, args, {
    env: { ...process.env, HOME: root, USERPROFILE: root },
    stdio: ['ignore', 'ignore', 'pipe'],
  });
  let errors = '';
  code.stderr.on('data', (chunk) => {
    errors += chunk;
  });
  let browser;
  try {
    const endpoint = await waitFor(() => {
      if (code.exitCode !== null) throw new Error(errors);
      return errors.match(/DevTools listening on (ws:\/\/\S+)/)?.[1];
    }, 'VS Code failed to start');
    browser = await chromium.connectOverCDP(endpoint, { noDefaults: true });
    const context = browser.contexts()[0];
    const page = context.pages()[0] ?? (await context.waitForEvent('page'));
    page.setDefaultTimeout(6000);
    await page.locator('.monaco-workbench').first().waitFor();
    const sidebar = await waitFor(async () => {
      const frame = page.frames().find((frame) => frame.url().includes('fake.html'));
      if (frame && (await frame.locator('.toolbar-tabs').count())) return frame;
      await page.keyboard.press(process.platform === 'darwin' ? 'Meta+Alt+p' : 'Control+Alt+p');
      await sleep(350);
    }, 'Projectify did not load');
    const native = (title) =>
      page
        .locator('.part.sidebar .action-label')
        .filter({ visible: true })
        .and(page.getByLabel(title, { exact: true }))
        .first()
        .click();
    await test(sidebar, (title) => sidebar.getByTitle(title, { exact: true }).first().click(), native);
  } catch (error) {
    console.error(errors.slice(-2000));
    throw error;
  } finally {
    await browser?.close();
    if (code.exitCode === null && code.signalCode === null) {
      const exited = once(code, 'exit');
      code.kill();
      await exited;
    }
  }
}

try {
  await Promise.all(
    [settings, join(root, '.ssh'), workspace].map((dir) => mkdir(dir, { recursive: true })),
  );
  await writeFile(ssh, config);
  await writeFile(
    join(settings, 'settings.json'),
    JSON.stringify({
      'telemetry.telemetryLevel': 'off',
      'workbench.startupEditor': 'none',
      'update.mode': 'none',
      'extensions.autoUpdate': false,
      'chat.disableAIFeatures': true,
    }),
  );

  await withSidebar(async (frame, click, native) => {
    await click('Groups');
    await native('Compact Rows');
    await frame.locator('.app--compact').waitFor();
    await native('Show Project Details');
    await frame.locator('.app--compact').waitFor({ state: 'detached' });
    await native('Add Project');
    await frame.locator('#folderPath').fill(workspace);
    await frame.getByText(/Already saved as/).waitFor();
    assert.ok(await frame.locator('.panel-btn--primary').isDisabled());
    await click('Close');
    await click('Tags');
    await frame.getByLabel('New tag name').fill('backend');
    await click('Create tag');
    await frame.getByText('backend', { exact: true }).first().waitFor();
    await click('Groups');
    await click('Configure');
    await frame.locator('#group').fill(' Work // API ');
    await frame.locator('#terminalProfile').fill('/bin/sh');
    await frame.getByLabel('Variable name').fill('MODE');
    await frame.getByLabel('Variable value').fill('test');
    await frame.getByText('backend', { exact: true }).click();
    await frame.getByText('Save', { exact: true }).click();
    await frame.locator('.tag-badge').first().waitFor();
    const local = (await readStorage()).projects[0];
    assert.equal(local.group, 'Work/API');
    assert.deepEqual(local.envVars, { MODE: 'test' });
    assert.equal(local.terminalProfile, '/bin/sh');
    await native('Collapse All');
    await frame.locator('.project-card').waitFor({ state: 'detached' });
    await native('Expand All');
    await frame.locator('.project-card').first().waitFor();
    await click('Configure');
    await click('Remove MODE');
    await frame.locator('#terminalProfile').fill('');
    await frame.getByText('Save', { exact: true }).click();
    await waitFor(async () => {
      const updated = (await readStorage()).projects[0];
      return !updated.terminalProfile && !updated.envVars;
    }, 'Clearing the profile or the last variable failed');

    await click('Remote');
    await click('Edit path for staging');
    const input = frame.getByLabel('Path for staging');
    await input.fill('/srv/example');
    await input.press('Enter');
    await frame.getByText('/srv/example', { exact: true }).waitFor();
    await click('Add project on staging');
    assert.equal(await frame.locator('#sshHost').inputValue(), 'staging');
    assert.equal(await frame.locator('#remotePath').inputValue(), '/srv/example');
    await frame.locator('#remotePath').fill(workspace.replaceAll('\\', '/').replace(/^[A-Z]:/i, ''));
    await frame.locator('#name').fill('SSH example');
    await frame.getByRole('button', { name: 'Add SSH Project' }).click();
    await frame.getByText('SSH example', { exact: true }).waitFor();
    const { projects } = await readStorage();
    assert.equal(projects.length, 2);
    assert.equal(projects.find((p) => p.name === 'SSH example').remoteHost, 'staging');
    assert.equal(projects.filter((p) => !p.remoteHost).length, 1);

    await click('Remote');
    await click('Remove connection staging');
    await frame.getByText('Cancel', { exact: true }).click();
    await click('Remove connection staging');
    await frame.getByText('Remove', { exact: true }).click();
    await frame.getByText('View removed connections').waitFor();
    assert.deepEqual((await readStorage()).removedHosts, ['staging', 'stage']);
    assert.equal(await readFile(ssh, 'utf8'), config);
  });

  await withSidebar(async (frame, click) => {
    await click('Remote');
    await frame.getByText('View removed connections').click();
    await click('Restore staging');
    await frame.getByText('/srv/example', { exact: true }).waitFor();
    await click('Reset path for staging');
    await frame.getByText('/home/dev', { exact: true }).waitFor();
    const state = await readStorage();
    assert.deepEqual(state.removedHosts, []);
    assert.equal(state.projects.length, 2);
    assert.equal(await readFile(ssh, 'utf8'), config);
    await click('Groups');
    await frame.locator('.search-bar__input').fill('SSH example');
    await click('More actions');
    await click('Remove');
    await frame.locator('.confirm-dialog__btn--confirm').click();
    await frame.getByText('No matching projects').waitFor();
    assert.equal((await readStorage()).projects.length, 1);
  });
  console.log('Projectify VS Code integration tests passed');
} finally {
  await rm(root, { recursive: true, force: true, maxRetries: 3 });
}
