/* eslint-disable @typescript-eslint/naming-convention */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { PermissionFlagsBits } from '@discordjs/core';

import type { PermissionName } from '../types/index.js';

import PermissionUtility from './ChannelPermissionsUtility.js';

const setup = (permissions: PermissionName[], thread: { owner_id: string } | null) => {
 const cache = { threads: { get: async () => thread } };
 const util = new PermissionUtility({} as never, cache as never, 'bot', {} as never);
 util.hydrator.channelPerms = async () =>
  permissions.reduce((sum, name) => sum | PermissionFlagsBits[name], 0n);
 return util;
};

const missing = (can: { response: boolean; permission?: PermissionName }) =>
 can.response ? null : can.permission;

const foreign = { owner_id: 'someone' };
const own = { owner_id: 'bot' };

test('deleting a thread needs Manage Threads, even for its own thread', async () => {
 for (const thread of [foreign, own]) {
  const allowed = setup(['ViewChannel', 'ManageThreads'], thread);
  const refused = setup(['ViewChannel', 'ManageChannels'], thread);
  assert.equal(missing(await allowed.canDeleteChannel('G', 'T')), null);
  assert.equal(missing(await refused.canDeleteChannel('G', 'T')), 'ManageThreads');
 }
});

test('deleting or editing a channel still needs Manage Channels', async () => {
 const allowed = setup(['ViewChannel', 'ManageChannels'], null);
 const refused = setup(['ViewChannel', 'ManageThreads'], null);
 assert.equal(missing(await allowed.canDeleteChannel('G', 'C')), null);
 assert.equal(missing(await allowed.canEdit('G', 'C')), null);
 assert.equal(missing(await refused.canDeleteChannel('G', 'C')), 'ManageChannels');
 assert.equal(missing(await refused.canEdit('G', 'C')), 'ManageChannels');
});

test('editing a thread needs Manage Threads unless the bot created it', async () => {
 const visible = ['ViewChannel'] as PermissionName[];
 assert.equal(missing(await setup(visible, foreign).canEdit('G', 'T')), 'ManageThreads');
 assert.equal(missing(await setup(visible, own).canEdit('G', 'T')), null);
 assert.equal(missing(await setup([], own).canEdit('G', 'T')), 'ViewChannel');
 assert.equal(
  missing(await setup(['ViewChannel', 'ManageThreads'], foreign).canEdit('G', 'T')),
  null,
 );
});

test('removing its own reaction needs no Manage Messages', async () => {
 const allowed = setup(['ViewChannel', 'ReadMessageHistory'], null);
 const refused = setup(['ViewChannel'], null);
 assert.equal(missing(await allowed.canDeleteMessageReaction('G', 'C')), null);
 assert.equal(missing(await refused.canDeleteMessageReaction('G', 'C')), 'ReadMessageHistory');
});

test('writing in a thread needs Send Messages in Threads, in a channel Send Messages', async () => {
 const inThreads = ['ViewChannel', 'SendMessagesInThreads'] as PermissionName[];
 const inChannels = ['ViewChannel', 'SendMessages'] as PermissionName[];
 const body = { content: 'hi' };

 assert.equal(missing(await setup(inThreads, foreign).canCreateMessage('G', 'T', body)), null);
 assert.equal(
  missing(await setup(inChannels, foreign).canCreateMessage('G', 'T', body)),
  'SendMessagesInThreads',
 );
 assert.equal(missing(await setup(inChannels, null).canCreateMessage('G', 'C', body)), null);
 assert.equal(
  missing(await setup(inThreads, null).canCreateMessage('G', 'C', body)),
  'SendMessages',
 );
});
test('only an emoji of another server needs Use External Emojis to react', async () => {
 const reacting = ['ViewChannel', 'ReadMessageHistory', 'AddReactions'] as PermissionName[];
 const emojis = new Map([
  ['1', { guild_id: 'G' }],
  ['2', { guild_id: 'elsewhere' }],
 ]);
 const check = async (permissions: PermissionName[], emoji: string) => {
  const util = setup(permissions, null);
  util.cache = { emojis: { get: async (id: string) => emojis.get(id) ?? null } } as never;
  return missing(await util.canAddMessageReaction('G', 'C', emoji));
 };

 for (const emoji of ['✅', 'own:1', 'a:own:1', 'ofTheApp:3']) {
  assert.equal(await check(reacting, emoji), null);
 }
 for (const emoji of ['foreign:2', 'a:foreign:2']) {
  assert.equal(await check(reacting, emoji), 'UseExternalEmojis');
  assert.equal(await check([...reacting, 'UseExternalEmojis'], emoji), null);
 }
 assert.equal(await check(['ViewChannel', 'ReadMessageHistory'], 'own:1'), 'AddReactions');
});
