import assert from 'node:assert/strict';
import test from 'node:test';
import { GROUPS, TREE, WEAVES } from '../src/app/catalog.js';

const ids = new Set(WEAVES.map((weave) => weave.id));

test('weave ids are unique and every weave has a known group', () => {
  assert.equal(ids.size, WEAVES.length);
  for (const weave of WEAVES) assert.ok(GROUPS.includes(weave.group), weave.id);
});

test('the identify tree only points at real questions and real weaves', () => {
  for (const node of Object.values(TREE)) {
    for (const option of node.options) {
      if (option.next) assert.ok(TREE[option.next], option.next);
      for (const id of option.ids ?? []) assert.ok(ids.has(id), id);
    }
  }
});
