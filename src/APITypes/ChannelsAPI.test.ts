/* eslint-disable @typescript-eslint/naming-convention */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { ChannelType } from '@discordjs/core';
import { DiscordAPIError } from '@discordjs/rest';

import { deletedByUs, rememberDelete } from '../ownDeletes.js';
import { RequestHandlerErrorKind } from '../types/index.js';

import ChannelsAPI from './ChannelsAPI.js';
import RequestHandlerError from './RequestHandlerError.js';

const channelId = '300000000000000003';
const guildId = '200000000000000002';
const token = `${Buffer.from('100000000000000001').toString('base64')}.x.y`;
const debug = { origin: 'Welcome', reason: 'welcome greeting' };
const payload = {
 id: channelId,
 type: ChannelType.GuildText,
 guild_id: guildId,
 name: 'general',
 permission_overwrites: [],
};

const apiError = (code: number, status: number) =>
 new DiscordAPIError({ code, message: 'nope' }, code, status, 'GET', '/channels', {});

const setup = (fetchChannel: () => Promise<unknown>) => {
 const redis = new Map<string, unknown[]>();
 const channels = new Map<string, unknown>();
 const threads = new Map<string, unknown>();
 const store = (map: Map<string, unknown>) => ({
  get: async (id: string) => map.get(id) ?? null,
  set: async (entry: { id: string }) => map.set(entry.id, entry),
 });
 const cache = {
  cacheDb: {
   get: async (key: string) => (redis.has(key) ? '1' : null),
   set: async (key: string, ...args: unknown[]) => redis.set(key, args),
  },
  channels: store(channels),
  threads: store(threads),
  messages: { get: async () => null },
 };
 const logger = { debug: () => null, warn: () => null, error: () => null };
 const api = new ChannelsAPI(token, logger as never, guildId, cache as never);
 const calls = { fetched: 0, sent: 0 };
 const errors: RequestHandlerError<never>[] = [];

 api.on('error', (error) => errors.push(error));
 api.util.hydrator.channels = {
  get: async () => {
   calls.fetched += 1;
   return fetchChannel();
  },
 } as never;
 api.util.canCreateMessage = async () => ({ response: true, debug: 0 });
 api.base.createMessage = async () => {
  calls.sent += 1;
  return { id: 'm' } as never;
 };

 return { api, calls, errors, redis, channels, threads };
};

const send = (api: ChannelsAPI) => api.createMessage(channelId, { content: 'hi' }, debug);

test('a channel missing from the cache is fetched, cached and used', async () => {
 const { api, calls, errors, channels } = setup(async () => payload);

 assert.ok(!((await send(api)) instanceof RequestHandlerError));
 await send(api);

 assert.deepEqual(calls, { fetched: 1, sent: 2 });
 assert.ok(channels.has(channelId));
 assert.equal(errors.length, 0);
});

test('a missing thread is stored as a thread', async () => {
 const thread = { ...payload, type: ChannelType.PublicThread, parent_id: '1' };
 const { api, threads, channels } = setup(async () => thread);

 await send(api);

 assert.ok(threads.has(channelId));
 assert.equal(channels.size, 0);
});

test('an unknown channel is marked for 30 days and every later attempt reports it', async () => {
 const { api, calls, errors, redis } = setup(async () => {
  throw apiError(10003, 404);
 });

 const first = await send(api);
 await send(api);

 assert.ok(first instanceof RequestHandlerError);
 assert.deepEqual(redis.get(`deleted-channels:${channelId}`), ['1', 'EX', 2592000]);
 assert.deepEqual(calls, { fetched: 1, sent: 0 });
 assert.equal(errors.length, 2);
 errors.forEach((error) => {
  assert.equal(error.errorMessage, `Channel ${channelId} was deleted`);
  assert.equal(error.kind, RequestHandlerErrorKind.ChannelDeleted);
  assert.equal((error.options as { guildId?: string }).guildId, guildId);
 });
});

test('a channel marked as deleted is refused even while it is cached', async () => {
 const { api, calls, channels, redis } = setup(async () => payload);
 channels.set(channelId, payload);
 redis.set(`deleted-channels:${channelId}`, []);

 assert.ok((await send(api)) instanceof RequestHandlerError);
 assert.deepEqual(calls, { fetched: 0, sent: 0 });
});

test('a channel the bot cannot see is not marked as deleted', async () => {
 const { api, errors, redis } = setup(async () => {
  throw apiError(50001, 403);
 });

 await send(api);

 assert.equal(redis.size, 0);
 assert.equal(errors[0]?.kind, RequestHandlerErrorKind.RequestFailed);
});

test('get marks an unknown channel, then refuses and reports it with the same error code', async () => {
 const { api, calls, errors } = setup(async () => {
  throw apiError(10003, 404);
 });

 await assert.rejects(api.get(channelId), { code: 10003 });
 await assert.rejects(api.get(channelId), { code: 10003 });

 assert.equal(calls.fetched, 1);
 assert.equal(errors.at(-1)?.kind, RequestHandlerErrorKind.ChannelDeleted);
});

test('our own deletion of a message is known before Discord reports it', async () => {
 const { api } = setup(async () => payload);
 const known: boolean[] = [];
 api.util.canDeleteMessage = async () => ({ response: true, debug: 0 }) as never;
 api.base.deleteMessage = async (_channel, id) => {
  known.push(deletedByUs(id));
 };

 await api.deleteMessage(channelId, '1', debug);

 assert.deepEqual(known, [true]);
 assert.equal(deletedByUs('2'), false);
});

test('only the latest thousand of our own deletions are kept', () => {
 Array.from({ length: 1001 }, (_, i) => rememberDelete(`late${i}`));

 assert.equal(deletedByUs('late0'), false);
 assert.equal(deletedByUs('late1'), true);
 assert.equal(deletedByUs('late1000'), true);
});

test('a reaction falls back to the alternative only when the main emoji is refused', async () => {
 const { api } = setup(async () => payload);
 const used: string[] = [];
 api.util.canAddMessageReaction = async (_, __, emoji) =>
  emoji === 'foreign:2'
   ? { response: false, debug: 5, message: 'no', kind: RequestHandlerErrorKind.MissingPermission }
   : { response: true, debug: 6 };
 api.base.addMessageReaction = async (_, __, emoji) => {
  used.push(emoji);
 };
 const react = (main: string) =>
  api.addMessageReaction(guildId, channelId, 'm', { main, alt: '✅' }, debug);

 await react('own:1');
 await react('foreign:2');
 assert.deepEqual(used, ['own:1', '✅']);
});
