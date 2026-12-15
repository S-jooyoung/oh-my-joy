import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseQuantity } from '../src/quantity.mjs';

test('parseQuantity rejects text that is not a number', () => {
  assert.throws(() => parseQuantity('abc'), RangeError);
});

test('parseQuantity reads a whole number', () => {
  assert.equal(parseQuantity('3'), 3);
});
