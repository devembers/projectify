import { describe, expect, it } from 'vitest';
import { connections, hostLabel, hostPath, matchesHost } from '../../../src/webview/utils/hosts.js';
import { isActive, isCurrent } from '../../../src/webview/utils/projectHelpers.js';
import { displayPath, locationKey, normalizeGroup, validHost } from '../../../src/shared/location.js';
import { createProject } from '../helpers/projectFactory.js';

describe('remote connections', () => {
  const server = { host: 'build', hostname: 'build.example.org', user: 'ci', port: 2222 };

  it('combines aliases but keeps different users, keys, ports and options distinct', () => {
    const hosts = connections([
      server,
      server,
      { ...server, host: 'builder' },
      { ...server, host: 'admin', user: 'admin' },
      { ...server, host: 'alt', port: 22 },
      { ...server, host: 'key', identityFile: 'key' },
      { ...server, host: 'jump', options: { ProxyJump: 'bastion' } },
    ]);
    expect(hosts).toHaveLength(5);
    const build = hosts.find((h) => h.host === 'build')!;
    expect(build.aliases).toEqual(['build', 'builder']);
    expect(hostLabel(build)).toBe('ci@build.example.org:2222');
    expect(matchesHost(build, '/srv/tools', 'BUILDER 2222 ci tools')).toBe(true);
    expect(matchesHost(build, '/srv/tools', 'builder admin')).toBe(false);
  });

  it('shows the saved folder, the user home or root in that order', () => {
    expect(hostPath(server, { build: '/test' })).toBe('/test');
    expect(hostPath(server, {})).toBe('/home/ci');
    expect(hostPath({ host: 'constructor' }, {})).toBe('/');
  });

  it('does not mark another connection or local folder as open for the same path', () => {
    const project = createProject({ remoteHost: server.host, rootPath: '/srv/app' });
    expect(isCurrent(project, '/srv/app')).toBe(false);
    expect(isCurrent(project, locationKey(project))).toBe(true);
    expect(isActive(project, ['ssh-remote+builder/srv/app'])).toBe(false);
    expect(isActive(project, ['ssh-remote+build/srv/app/'])).toBe(true);
    expect(displayPath(project)).toBe('build:/srv/app');
    expect(normalizeGroup(' / Work // Web/ ')).toBe('Work/Web');
    expect(validHost('dev@staging')).toBe(true);
    expect(validHost('staging/home')).toBe(false);
  });
});
