import assert from 'node:assert/strict';
import { test } from 'node:test';

import { PermissionFlagsBits } from '@discordjs/core';

import InvitesAPI from './InvitesAPI.js';
import RequestHandlerError from './RequestHandlerError.js';

const token = `${Buffer.from('100000000000000001').toString('base64')}.x.y`;
const debug = { origin: 'Info', reason: 'test' };

const remove = async (permissions: bigint) => {
 const logger = { debug: () => null, warn: () => null, error: () => null };
 const api = new InvitesAPI(token, logger as never, 'G', {} as never);
 const deleted: string[] = [];
 (api as unknown as { hydrator: unknown }).hydrator = { channelPerms: async () => permissions };
 api.base.delete = async (code) => {
  deleted.push(code);
  return {} as never;
 };
 const result = await api.delete('C', 'code', debug);
 return { refused: result instanceof RequestHandlerError, deleted: deleted.length };
};

test('an invite may be deleted with Manage Channels or Manage Server', async () => {
 const { ManageChannels, ManageGuild, ViewChannel } = PermissionFlagsBits;

 assert.deepEqual(await remove(ManageChannels), { refused: false, deleted: 1 });
 assert.deepEqual(await remove(ManageGuild), { refused: false, deleted: 1 });
 assert.deepEqual(await remove(ViewChannel), { refused: true, deleted: 0 });
});
