import { getChannelPerms, getGuildPerms, getRoleHierarchy, type Cache } from '@ayako/utility';
import {
 ChannelType,
 ChannelsAPI as DiscordChannelsAPI,
 GuildsAPI as DiscordGuildsAPI,
 type APIChannel,
 type APIRole,
 type APIThreadChannel,
 type Snowflake,
} from '@discordjs/core';
import { DiscordAPIError, type REST } from '@discordjs/rest';
import { RESTJSONErrorCodes } from 'discord-api-types/v10';

export const INDETERMINATE_PERMS = ~0n;

export enum HierarchyVerdict {
 Above = 'above',
 NotAbove = 'notAbove',
 Indeterminate = 'indeterminate',
}

const threadTypes = [
 ChannelType.AnnouncementThread,
 ChannelType.PublicThread,
 ChannelType.PrivateThread,
];

type CachedChannel = NonNullable<Awaited<ReturnType<Cache['channels']['get']>>>;
type CachedThread = NonNullable<Awaited<ReturnType<Cache['threads']['get']>>>;

const deletedTtl = 2592000;
const deletedKey = (channelId: Snowflake) => `deleted-channels:${channelId}`;

export const isUnknownChannel = (error: unknown): error is DiscordAPIError =>
 error instanceof DiscordAPIError && error.code === RESTJSONErrorCodes.UnknownChannel;

export const unknownChannel = (channelId: Snowflake) =>
 new DiscordAPIError(
  { code: RESTJSONErrorCodes.UnknownChannel, message: 'Unknown Channel' },
  RESTJSONErrorCodes.UnknownChannel,
  404,
  'GET',
  `/channels/${channelId}`,
  {},
 );

const rolesFetchedAt = new Map<Snowflake, number>();

export default class PermissionHydrator {
 cache: Cache;
 guilds: Pick<DiscordGuildsAPI, 'get' | 'getMember' | 'getRoles'>;
 channels: Pick<DiscordChannelsAPI, 'get'>;

 constructor(cache: Cache, rest: REST) {
  this.cache = cache;
  this.guilds = new DiscordGuildsAPI(rest);
  this.channels = new DiscordChannelsAPI(rest);
 }

 async guildPerms(guildId: Snowflake, userId: Snowflake): Promise<bigint> {
  if (!(await this.ensureGuildEntities(guildId, userId))) return INDETERMINATE_PERMS;

  return (await getGuildPerms.call(this.cache, guildId, userId)).response;
 }

 async roleHierarchy(
  guildId: Snowflake,
  executorId: Snowflake,
  targetId: Snowflake,
 ): Promise<HierarchyVerdict> {
  const [executorKnown, targetKnown] = await Promise.all([
   this.ensureGuildEntities(guildId, executorId),
   this.ensureMember(guildId, targetId),
  ]);
  if (!executorKnown || !targetKnown) return HierarchyVerdict.Indeterminate;
  if (!(await this.ensureRoles(guildId, targetId))) return HierarchyVerdict.Indeterminate;

  const { response } = await getRoleHierarchy.call(this.cache, guildId, executorId, targetId);
  return response ? HierarchyVerdict.Above : HierarchyVerdict.NotAbove;
 }

 async channelPerms(guildId: Snowflake, userId: Snowflake, channelId: Snowflake): Promise<bigint> {
  const [channelKnown, guildKnown] = await Promise.all([
   this.ensureChannel(channelId),
   this.ensureGuildEntities(guildId, userId),
  ]);
  if (!channelKnown || !guildKnown) return INDETERMINATE_PERMS;

  return (await getChannelPerms.call(this.cache, guildId, userId, channelId)).allow;
 }

 private async ensureGuildEntities(guildId: Snowflake, userId: Snowflake): Promise<boolean> {
  const [memberKnown, guildKnown] = await Promise.all([
   this.ensureMember(guildId, userId),
   this.ensureGuild(guildId),
  ]);

  return memberKnown && guildKnown && (await this.ensureRoles(guildId, userId));
 }

 private async ensureMember(guildId: Snowflake, userId: Snowflake): Promise<boolean> {
  if (await this.cache.members.get(guildId, userId)) return true;

  const fetched = await this.guilds.getMember(guildId, userId).catch(() => null);
  if (!fetched) return false;

  await this.cache.members.set(fetched, guildId);
  return true;
 }

 private async ensureGuild(guildId: Snowflake): Promise<boolean> {
  if (await this.cache.guilds.get(guildId)) return true;

  const fetched = await this.guilds.get(guildId).catch(() => null);
  if (!fetched) return false;

  await this.cache.guilds.set(fetched);
  await this.storeRoles(guildId, fetched.roles);
  return true;
 }

 private async ensureRoles(guildId: Snowflake, userId: Snowflake): Promise<boolean> {
  const [member, roles] = await Promise.all([
   this.cache.members.get(guildId, userId),
   this.cache.roles.getAll(guildId),
  ]);
  const cached = new Set(roles.map((role) => role.id));
  if ([guildId, ...(member?.roles ?? [])].every((id) => cached.has(id))) return true;
  if (Date.now() - (rolesFetchedAt.get(guildId) ?? 0) < 300000) return true;

  const fetched = await this.guilds.getRoles(guildId).catch(() => null);
  if (!fetched) return false;

  await this.storeRoles(guildId, fetched);
  return true;
 }

 private async storeRoles(guildId: Snowflake, roles: APIRole[]): Promise<void> {
  await Promise.all(roles.map((role) => this.cache.roles.set(role, guildId)));
  rolesFetchedAt.set(guildId, Date.now());
 }

 async isDeleted(channelId: Snowflake): Promise<boolean> {
  return !!(await this.cache.cacheDb.get(deletedKey(channelId)));
 }

 async fetchChannel(channelId: Snowflake): Promise<APIChannel> {
  try {
   return await this.channels.get(channelId);
  } catch (error) {
   if (isUnknownChannel(error)) {
    await this.cache.cacheDb.set(deletedKey(channelId), '1', 'EX', deletedTtl);
   }
   throw error;
  }
 }

 async resolveChannel(channelId: Snowflake): Promise<CachedChannel | CachedThread> {
  const [deleted, channel, thread] = await Promise.all([
   this.isDeleted(channelId),
   this.cache.channels.get(channelId),
   this.cache.threads.get(channelId),
  ]);
  if (deleted) throw unknownChannel(channelId);

  if (channel?.permission_overwrites) return channel;
  return thread ?? this.storeChannel(await this.fetchChannel(channelId));
 }

 private async storeChannel(fetched: APIChannel): Promise<CachedChannel | CachedThread> {
  if (threadTypes.includes(fetched.type)) {
   await this.cache.threads.set(fetched as APIThreadChannel);
   return fetched as CachedThread;
  }

  await this.cache.channels.set(fetched as Parameters<Cache['channels']['set']>[0]);
  return fetched as CachedChannel;
 }

 private async ensureChannel(channelId: Snowflake): Promise<boolean> {
  const channel = await this.resolveChannel(channelId).catch(() => null);
  if (!channel) return false;
  if (!threadTypes.includes(channel.type)) return true;

  return !!channel.parent_id && this.ensureChannel(channel.parent_id);
 }
}
