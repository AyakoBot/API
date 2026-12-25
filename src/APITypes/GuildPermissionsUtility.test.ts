/* eslint-disable @typescript-eslint/naming-convention */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { PermissionFlagsBits } from '@discordjs/core';

import GuildPermissionsUtility from './GuildPermissionsUtility.js';

const setup = (
 everywhere: bigint,
 inChannel: Record<string, bigint>,
 channel_id: string | null,
) => {
 const cache = { voices: { get: async () => (channel_id ? { channel_id } : null) } };
 const util = new GuildPermissionsUtility({} as never, cache as never, 'bot', {} as never);
 util.hydrator.guildPerms = async () => everywhere;
 util.hydrator.channelPerms = async (_guild, _user, channel) => inChannel[channel];
 return async (body: object) => (await util.canEditMember('G', body, 'U')).response;
};

const { MoveMembers } = PermissionFlagsBits;

test('moving a member needs Move Members in the channel the member is in', async () => {
 const target = { channel_id: 'target' };

 assert.equal(await setup(0n, { source: MoveMembers, target: 0n }, 'source')(target), true);
 assert.equal(await setup(0n, { source: 0n, target: MoveMembers }, 'source')(target), false);
 assert.equal(await setup(MoveMembers, { source: 0n }, 'source')(target), false);
 assert.equal(await setup(0n, { source: MoveMembers }, 'source')({ channel_id: null }), true);
});

test('without a known voice channel the server-wide Move Members decides', async () => {
 assert.equal(await setup(MoveMembers, {}, null)({ channel_id: 'target' }), true);
 assert.equal(await setup(0n, {}, null)({ channel_id: 'target' }), false);
});
