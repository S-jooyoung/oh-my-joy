import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatLabel } from '../src/label.mjs';

test('formatLabel trims and capitalizes a label', () => {
  assert.equal(formatLabel('  widget '), 'Widget');
});
