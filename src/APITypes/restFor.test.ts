import assert from 'node:assert/strict';
import { afterEach, describe, it, mock } from 'node:test';

import { DefaultRestOptions } from '@discordjs/rest';

import { restFor, wrapRequests, type DiscordRequest } from './restFor.js';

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

describe('wrapRequests', () => {
 afterEach(() => {
  mock.restoreAll();
  wrapRequests((_, send) => send());
 });

 const answer = (respond: () => Promise<{ status: number }>) =>
  mock.method(DefaultRestOptions, 'makeRequest', respond as never);

 it('asks Discord directly while nobody wraps the requests', async () => {
  const asked = answer(async () => ({ status: 200 }));

  await restFor('MTIz.g.h').options.makeRequest('http://nirn/api/v10/gateway', {} as never);

  assert.equal(asked.mock.callCount(), 1);
 });

 it('hands every request to the wrapper, which sends it', async () => {
  const asked = answer(async () => ({ status: 404 }));
  const seen: DiscordRequest[] = [];
  const { makeRequest } = restFor('MTIz.i.j').options;

  wrapRequests((request, send) => {
   seen.push(request);
   return send();
  });
  const response = await makeRequest('http://nirn/api/v10/users/@me', { method: 'PATCH' } as never);

  assert.equal(response.status, 404);
  assert.equal(asked.mock.callCount(), 1);
  assert.deepEqual(seen, [
   { token: 'MTIz.i.j', method: 'PATCH', url: 'http://nirn/api/v10/users/@me' },
  ]);
 });
});
