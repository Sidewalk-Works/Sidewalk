import fs from 'fs';
import path from 'path';

const { findBreakingChanges } = require('../../../contracts/check-contract');
const snapshot = require('../../../contracts/api-snapshot.json');

/** The routes as declared in the API source, in OpenAPI shape. */
function routesFromSource() {
  const source = fs.readFileSync(path.resolve(__dirname, '../../../../api/src/auth/auth.controller.ts'), 'utf8');
  const prefix = /@Controller\("([^"]+)"\)/.exec(source)![1];
  const paths: Record<string, Record<string, unknown>> = {};
  for (const [, method, route] of source.matchAll(/@(Get|Post|Patch|Delete)\("([^"]*)"\)/g)) {
    const full = `/api/v1/${prefix}/${route}`;
    paths[full] = { ...paths[full], [method!.toLowerCase()]: {} };
  }
  return { paths };
}

describe('API contract', () => {
  it('still offers every route the app uses', () => {
    expect(findBreakingChanges(snapshot, routesFromSource())).toEqual([]);
  });

  it('fails on a removed route or method', () => {
    const current = { paths: { '/a': { get: {} } } };
    expect(findBreakingChanges({ paths: { '/a': ['post'], '/b': ['get'] } }, current)).toEqual([
      'missing POST /a',
      'missing path /b',
    ]);
  });
});
