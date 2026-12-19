import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { restFor } from './restFor.js';

describe('restFor', () => {
 it('returns one client per token', () => {
  assert.equal(restFor('MTIz.a.b'), restFor('MTIz.a.b'));
 });

 it('treats the Bot prefix as the same token', () => {
  assert.equal(restFor('Bot MTIz.c.d'), restFor('MTIz.c.d'));
 });

 it('keeps tokens apart', () => {
  assert.notEqual(restFor('MTIz.e.f'), restFor('NDU2.e.f'));
 });
});
