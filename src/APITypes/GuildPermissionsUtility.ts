import { type Cache, type logger as Logger } from '@ayako/utility';
import { type GuildsAPI, PermissionFlagsBits } from '@discordjs/core';
import type { REST } from '@discordjs/rest';
import type { GuildFeature } from 'discord-api-types/v10';

import { type PermissionName, RequestHandlerErrorKind } from '../types/index.js';

import API from './API.js';
import PermissionHydrator, { HierarchyVerdict } from './PermissionHydrator.js';

// todo: switch to djs GuildFeature once implemented
const pruneRequiresAdmin = 'PRUNE_REQUIRES_ADMIN' as GuildFeature;

type Disallowed = {
 response: false;
 debug: number;
 message: string;
 kind: RequestHandlerErrorKind;
 permission?: PermissionName;
};
type Allowed = { response: true; debug: number };

export default class GuildPermissionsUtility {
 logger: typeof Logger;
 cache: Cache;
 botId: string;
 hydrator: PermissionHydrator;

 constructor(logger: typeof Logger, cache: Cache, botId: string, rest: REST) {
  this.logger = logger;
  this.cache = cache;
  this.botId = botId;
  this.hydrator = new PermissionHydrator(cache, rest);
 }

 async canManageGuild(guildId: string): Promise<Disallowed | Allowed> {
  const perms = await this.hydrator.guildPerms(guildId, this.botId);

  if (!API.hasPerm(perms, PermissionFlagsBits.ManageGuild)) {
   return {
    response: false,
    debug: 1,
    message: 'Missing ManageGuild permission',
    kind: RequestHandlerErrorKind.MissingPermission,
    permission: 'ManageGuild',
   };
  }

  return { response: true, debug: 2 };
 }

 async canManageChannels(guildId: string): Promise<Disallowed | Allowed> {
  const perms = await this.hydrator.guildPerms(guildId, this.botId);

  if (!API.hasPerm(perms, PermissionFlagsBits.ManageChannels)) {
   return {
    response: false,
    debug: 1,
    message: 'Missing ManageChannels permission',
    kind: RequestHandlerErrorKind.MissingPermission,
    permission: 'ManageChannels',
   };
  }

  return { response: true, debug: 2 };
 }

 async canBanMembers(guildId: string): Promise<Disallowed | Allowed> {
  const perms = await this.hydrator.guildPerms(guildId, this.botId);

  if (!API.hasPerm(perms, PermissionFlagsBits.BanMembers)) {
   return {
    response: false,
    debug: 1,
    message: 'Missing BanMembers permission',
    kind: RequestHandlerErrorKind.MissingPermission,
    permission: 'BanMembers',
   };
  }

  return { response: true, debug: 2 };
 }

 async canKickMembers(guildId: string): Promise<Disallowed | Allowed> {
  const perms = await this.hydrator.guildPerms(guildId, this.botId);

  if (!API.hasPerm(perms, PermissionFlagsBits.KickMembers)) {
   return {
    response: false,
    debug: 1,
    message: 'Missing KickMembers permission',
    kind: RequestHandlerErrorKind.MissingPermission,
    permission: 'KickMembers',
   };
  }

  return { response: true, debug: 2 };
 }

 async canManageRoles(guildId: string): Promise<Disallowed | Allowed> {
  const perms = await this.hydrator.guildPerms(guildId, this.botId);

  if (!API.hasPerm(perms, PermissionFlagsBits.ManageRoles)) {
   return {
    response: false,
    debug: 1,
    message: 'Missing ManageRoles permission',
    kind: RequestHandlerErrorKind.MissingPermission,
    permission: 'ManageRoles',
   };
  }

  return { response: true, debug: 2 };
 }

 async canManageWebhooks(guildId: string): Promise<Disallowed | Allowed> {
  const perms = await this.hydrator.guildPerms(guildId, this.botId);

  if (!API.hasPerm(perms, PermissionFlagsBits.ManageWebhooks)) {
   return {
    response: false,
    debug: 1,
    message: 'Missing ManageWebhooks permission',
    kind: RequestHandlerErrorKind.MissingPermission,
    permission: 'ManageWebhooks',
   };
  }

  return { response: true, debug: 2 };
 }

 async canViewAuditLog(guildId: string): Promise<Disallowed | Allowed> {
  const perms = await this.hydrator.guildPerms(guildId, this.botId);

  if (!API.hasPerm(perms, PermissionFlagsBits.ViewAuditLog)) {
   return {
    response: false,
    debug: 1,
    message: 'Missing ViewAuditLog permission',
    kind: RequestHandlerErrorKind.MissingPermission,
    permission: 'ViewAuditLog',
   };
  }

  return { response: true, debug: 2 };
 }

 async canManageGuildExpressions(guildId: string): Promise<Disallowed | Allowed> {
  const perms = await this.hydrator.guildPerms(guildId, this.botId);

  if (
   !API.hasPerm(perms, PermissionFlagsBits.ManageGuildExpressions) &&
   !API.hasPerm(perms, PermissionFlagsBits.CreateGuildExpressions)
  ) {
   return {
    response: false,
    debug: 1,
    message: 'Missing ManageGuildExpressions or CreateGuildExpressions permission',
    kind: RequestHandlerErrorKind.MissingPermission,
    permission: 'ManageGuildExpressions',
   };
  }

  return { response: true, debug: 2 };
 }

 async canCreateGuildExpressions(guildId: string): Promise<Disallowed | Allowed> {
  const perms = await this.hydrator.guildPerms(guildId, this.botId);

  if (!API.hasPerm(perms, PermissionFlagsBits.CreateGuildExpressions)) {
   return {
    response: false,
    debug: 1,
    message: 'Missing CreateGuildExpressions permission',
    kind: RequestHandlerErrorKind.MissingPermission,
    permission: 'CreateGuildExpressions',
   };
  }

  return { response: true, debug: 2 };
 }

 async canManageEvents(guildId: string): Promise<Disallowed | Allowed> {
  const perms = await this.hydrator.guildPerms(guildId, this.botId);

  if (!API.hasPerm(perms, PermissionFlagsBits.ManageEvents)) {
   return {
    response: false,
    debug: 1,
    message: 'Missing ManageEvents permission',
    kind: RequestHandlerErrorKind.MissingPermission,
    permission: 'ManageEvents',
   };
  }

  return { response: true, debug: 2 };
 }

 async canBulkBanUsers(guildId: string): Promise<Disallowed | Allowed> {
  const perms = await this.hydrator.guildPerms(guildId, this.botId);

  if (!API.hasPerm(perms, PermissionFlagsBits.BanMembers)) {
   return {
    response: false,
    debug: 1,
    message: 'Missing BanMembers permission',
    kind: RequestHandlerErrorKind.MissingPermission,
    permission: 'BanMembers',
   };
  }

  if (!API.hasPerm(perms, PermissionFlagsBits.ManageGuild)) {
   return {
    response: false,
    debug: 2,
    message: 'Missing ManageGuild permission',
    kind: RequestHandlerErrorKind.MissingPermission,
    permission: 'ManageGuild',
   };
  }

  return { response: true, debug: 3 };
 }

 async canPrune(guildId: string): Promise<Disallowed | Allowed> {
  const perms = await this.hydrator.guildPerms(guildId, this.botId);
  const guild = await this.cache.guilds.get(guildId);

  if (guild?.features?.includes(pruneRequiresAdmin)) {
   if (!API.hasPerm(perms, PermissionFlagsBits.Administrator)) {
    return {
     response: false,
     debug: 1,
     message: 'Missing Administrator permission',
     kind: RequestHandlerErrorKind.MissingPermission,
     permission: 'Administrator',
    };
   }

   return { response: true, debug: 2 };
  }

  if (!API.hasPerm(perms, PermissionFlagsBits.KickMembers)) {
   return {
    response: false,
    debug: 3,
    message: 'Missing KickMembers permission',
    kind: RequestHandlerErrorKind.MissingPermission,
    permission: 'KickMembers',
   };
  }

  if (!API.hasPerm(perms, PermissionFlagsBits.ManageGuild)) {
   return {
    response: false,
    debug: 4,
    message: 'Missing ManageGuild permission',
    kind: RequestHandlerErrorKind.MissingPermission,
    permission: 'ManageGuild',
   };
  }

  return { response: true, debug: 5 };
 }

 async canEditOnboarding(guildId: string): Promise<Disallowed | Allowed> {
  const perms = await this.hydrator.guildPerms(guildId, this.botId);

  if (!API.hasPerm(perms, PermissionFlagsBits.ManageGuild)) {
   return {
    response: false,
    debug: 1,
    message: 'Missing ManageGuild permission',
    kind: RequestHandlerErrorKind.MissingPermission,
    permission: 'ManageGuild',
   };
  }

  if (!API.hasPerm(perms, PermissionFlagsBits.ManageRoles)) {
   return {
    response: false,
    debug: 2,
    message: 'Missing ManageRoles permission',
    kind: RequestHandlerErrorKind.MissingPermission,
    permission: 'ManageRoles',
   };
  }

  return { response: true, debug: 3 };
 }

 async canAddMember(
  guildId: string,
  body: Parameters<GuildsAPI['addMember']>[2],
 ): Promise<Disallowed | Allowed> {
  const perms = await this.hydrator.guildPerms(guildId, this.botId);

  if (!API.hasPerm(perms, PermissionFlagsBits.CreateInstantInvite)) {
   return {
    response: false,
    debug: 1,
    message: 'Missing CreateInstantInvite permission',
    kind: RequestHandlerErrorKind.MissingPermission,
    permission: 'CreateInstantInvite',
   };
  }

  if (body.nick !== undefined && !API.hasPerm(perms, PermissionFlagsBits.ManageNicknames)) {
   return {
    response: false,
    debug: 2,
    message: 'Missing ManageNicknames permission',
    kind: RequestHandlerErrorKind.MissingPermission,
    permission: 'ManageNicknames',
   };
  }

  if (body.roles !== undefined && !API.hasPerm(perms, PermissionFlagsBits.ManageRoles)) {
   return {
    response: false,
    debug: 3,
    message: 'Missing ManageRoles permission',
    kind: RequestHandlerErrorKind.MissingPermission,
    permission: 'ManageRoles',
   };
  }

  if (body.mute !== undefined && !API.hasPerm(perms, PermissionFlagsBits.MuteMembers)) {
   return {
    response: false,
    debug: 4,
    message: 'Missing MuteMembers permission',
    kind: RequestHandlerErrorKind.MissingPermission,
    permission: 'MuteMembers',
   };
  }

  if (body.deaf !== undefined && !API.hasPerm(perms, PermissionFlagsBits.DeafenMembers)) {
   return {
    response: false,
    debug: 5,
    message: 'Missing DeafenMembers permission',
    kind: RequestHandlerErrorKind.MissingPermission,
    permission: 'DeafenMembers',
   };
  }

  return { response: true, debug: 6 };
 }

 private async voicePerms(guildId: string, userId: string, everywhere: bigint): Promise<bigint> {
  const current = (await this.cache.voices.get(guildId, userId))?.channel_id;
  return current ? this.hydrator.channelPerms(guildId, this.botId, current) : everywhere;
 }

 async canEditMember(
  guildId: string,
  body: Parameters<GuildsAPI['editMember']>[2],
  userId: string,
 ): Promise<Disallowed | Allowed> {
  const targetsMember =
   body?.nick !== undefined ||
   body?.mute !== undefined ||
   body?.deaf !== undefined ||
   body?.communication_disabled_until !== undefined;

  if (targetsMember) {
   const hierarchy = await this.hydrator.roleHierarchy(guildId, this.botId, userId);
   if (hierarchy === HierarchyVerdict.NotAbove) {
    return {
     response: false,
     debug: 0,
     message: 'Bot role <= target user role',
     kind: RequestHandlerErrorKind.Hierarchy,
    };
   }
  }

  const perms = await this.hydrator.guildPerms(guildId, this.botId);

  if (body?.nick !== undefined && !API.hasPerm(perms, PermissionFlagsBits.ManageNicknames)) {
   return {
    response: false,
    debug: 1,
    message: 'Missing ManageNicknames permission',
    kind: RequestHandlerErrorKind.MissingPermission,
    permission: 'ManageNicknames',
   };
  }

  if (body?.roles !== undefined && !API.hasPerm(perms, PermissionFlagsBits.ManageRoles)) {
   return {
    response: false,
    debug: 2,
    message: 'Missing ManageRoles permission',
    kind: RequestHandlerErrorKind.MissingPermission,
    permission: 'ManageRoles',
   };
  }

  if (body?.mute !== undefined && !API.hasPerm(perms, PermissionFlagsBits.MuteMembers)) {
   return {
    response: false,
    debug: 3,
    message: 'Missing MuteMembers permission',
    kind: RequestHandlerErrorKind.MissingPermission,
    permission: 'MuteMembers',
   };
  }

  if (body?.deaf !== undefined && !API.hasPerm(perms, PermissionFlagsBits.DeafenMembers)) {
   return {
    response: false,
    debug: 4,
    message: 'Missing DeafenMembers permission',
    kind: RequestHandlerErrorKind.MissingPermission,
    permission: 'DeafenMembers',
   };
  }

  if (
   body?.channel_id !== undefined &&
   !API.hasPerm(await this.voicePerms(guildId, userId, perms), PermissionFlagsBits.MoveMembers)
  ) {
   return {
    response: false,
    debug: 5,
    message: 'Missing MoveMembers permission',
    kind: RequestHandlerErrorKind.MissingPermission,
    permission: 'MoveMembers',
   };
  }

  if (
   body?.communication_disabled_until !== undefined &&
   !API.hasPerm(perms, PermissionFlagsBits.ModerateMembers)
  ) {
   return {
    response: false,
    debug: 6,
    message: 'Missing ModerateMembers permission',
    kind: RequestHandlerErrorKind.MissingPermission,
    permission: 'ModerateMembers',
   };
  }

  return { response: true, debug: 7 };
 }
}
