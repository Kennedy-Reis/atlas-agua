import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isDifferentBuild, readBuildId } from './versionLogic';

test('same build is not an update; any other build is, including a rollback', () => {
  assert.equal(isDifferentBuild('200', { buildId: '200' }), false);
  assert.equal(isDifferentBuild('200', { buildId: '300' }), true);
  assert.equal(isDifferentBuild('200', { buildId: '100' }), true);
});

test('unexpected payloads never announce an update', () => {
  for (const payload of [null, undefined, 'x', 7, [], {}, { buildId: '' }, { buildId: 300 }]) {
    assert.equal(readBuildId(payload), null);
    assert.equal(isDifferentBuild('200', payload), false);
  }
});
