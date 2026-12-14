import { describe, expect, it } from 'vitest';
import { createProject } from '../helpers/projectFactory.js';
import { matchesProject } from '../../../src/webview/utils/projectHelpers.js';

describe('matchesProject', () => {
  const project = createProject({
    name: 'Payments API',
    rootPath: '/services/checkout',
    group: 'Work/Backend',
    tags: ['TypeScript'],
    remoteHost: 'build.example.org',
  });

  it('combines terms across tags, paths and nested groups in any order', () => {
    expect(matchesProject(project, '  CHECKout  typeScript  backend api ')).toBe(true);
    expect(matchesProject(project, 'payment frontend')).toBe(false);
  });

  it('matches both SSH aliases and hostnames', () => {
    expect(matchesProject(project, 'build.example')).toBe(true);
    expect(matchesProject(project, 'staging api', ['staging'])).toBe(true);
    expect(matchesProject(project, 'staging')).toBe(false);
  });

  it('keeps all projects for blank queries', () => {
    expect(matchesProject(createProject(), '   ')).toBe(true);
  });
});
