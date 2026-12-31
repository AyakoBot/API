/* eslint-disable @typescript-eslint/naming-convention */
import assert from 'node:assert/strict';
import { afterEach, describe, it, mock } from 'node:test';
import { inspect } from 'node:util';

import { DefaultRestOptions } from '@discordjs/rest';

import OAuth2API from './OAuth2API.js';
import RequestHandlerError from './RequestHandlerError.js';

const logger = { debug: () => undefined, warn: () => undefined, error: () => undefined };
const client = { id: '1', secret: 'client-secret' };
const meta = { origin: 'test', reason: 'test' };

const answering = (status: number, body: unknown) =>
 mock.method(
  DefaultRestOptions,
  'makeRequest',
  (async () =>
   new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
   })) as never,
 );

const oauth2 = new OAuth2API('MTIz.r.v', logger as never, 'guild');
const revoke = () => oauth2.revokeToken(client, { token: 'old' }, meta);

afterEach(() => mock.restoreAll());

describe('failed requests', () => {
 it('carry neither secrets nor tokens', async () => {
  const id = { client_id: '1', client_secret: 'client-secret' };
  const requests = [
   () => oauth2.revokeToken(client, { token: 'user-token' }, meta),
   () =>
    oauth2.refreshToken({ ...id, grant_type: 'refresh_token', refresh_token: 'user-token' }, meta),
   () =>
    oauth2.tokenExchange(
     { ...id, grant_type: 'authorization_code', code: 'user-token', redirect_uri: 'x' },
     meta,
    ),
  ];
  answering(400, { error: 'invalid_request' });

  for (const request of requests) {
   const failed = await request();

   assert.ok(failed instanceof RequestHandlerError);
   assert.doesNotMatch(inspect(failed, { depth: null }), /client-secret|user-token/);
  }
 });
});

describe('revokeToken', () => {
 it('sends id and secret in the form, because the proxy refuses them as a header', async () => {
  const asked = answering(200, {});

  assert.equal(await revoke(), undefined);

  const [url, init] = asked.mock.calls[0].arguments as unknown as [string, RequestInit];
  assert.match(url, /\/oauth2\/token\/revoke$/);
  assert.equal(new Headers(init.headers).get('authorization'), null);
  assert.deepEqual(Object.fromEntries(new URLSearchParams(String(init.body))), {
   token: 'old',
   client_id: '1',
   client_secret: 'client-secret',
  });
 });

 it('reports a refused secret quietly, because only the server can correct it', async () => {
  answering(401, { error: 'invalid_client' });

  const refused = await revoke();

  assert.ok(refused instanceof RequestHandlerError);
  assert.equal(refused.silent, true);
 });

 it('reports every other failure', async () => {
  answering(400, { error: 'unsupported_token_type' });

  const failed = await revoke();

  assert.ok(failed instanceof RequestHandlerError);
  assert.equal(failed.silent, false);
 });
});
