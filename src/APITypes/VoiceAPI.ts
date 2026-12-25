import { type Cache, type logger as Logger, type MakeRequired } from '@ayako/utility';
import { VoiceAPI as DiscordVoiceAPI, PermissionFlagsBits, type Snowflake } from '@discordjs/core';

import { RequestHandlerErrorKind } from '../types/index.js';

import API from './API.js';
import PermissionHydrator from './PermissionHydrator.js';

export default class VoiceAPI extends API {
 base: DiscordVoiceAPI;
 private cache: Cache;
 private hydrator: PermissionHydrator;

 constructor(token: string, logger: typeof Logger, guildId: string, cache: Cache) {
  super(token, logger, guildId);

  this.base = new DiscordVoiceAPI(this.rest);
  this.cache = cache;
  this.hydrator = new PermissionHydrator(cache, this.rest);
 }

 getVoiceRegions({ origin, reason }: { origin: string; reason: string }) {
  return this.base
   .getVoiceRegions()
   .catch((err) =>
    this.createError(
     { applicationId: this.appId, guildId: undefined },
     {
      action: 'get voice regions',
      detail: origin,
      debug: -1,
      message: reason,
      kind: RequestHandlerErrorKind.RequestFailed,
     },
     { errorMessage: err.message, error: err },
    ),
   );
 }

 getUserVoiceState(userId: Snowflake, { origin, reason }: { origin: string; reason: string }) {
  return this.base
   .getUserVoiceState(this.guildId, userId)
   .then((res) => {
    this.cache.voices.set(res);
    return this.cache.voices.apiToR(res);
   })
   .catch((err) =>
    this.createError(
     { guildId: this.guildId },
     {
      action: 'get user voice state',
      detail: origin,
      debug: -1,
      message: reason,
      kind: RequestHandlerErrorKind.RequestFailed,
     },
     { errorMessage: err.message, error: err },
    ),
   );
 }

 getVoiceState({ origin, reason }: { origin: string; reason: string }) {
  return this.base
   .getVoiceState(this.guildId)
   .then((res) => {
    this.cache.voices.set(res);
    return this.cache.voices.apiToR(res);
   })
   .catch((err) =>
    this.createError(
     { guildId: this.guildId },
     {
      action: 'get current user voice state',
      detail: origin,
      debug: -1,
      message: reason,
      kind: RequestHandlerErrorKind.RequestFailed,
     },
     { errorMessage: err.message, error: err },
    ),
   );
 }

 async editUserVoiceState(
  userId: Snowflake,
  body: MakeRequired<Parameters<DiscordVoiceAPI['editUserVoiceState']>[2], 'channel_id'>,
  { origin, reason }: { origin: string; reason: string },
 ) {
  const perms = await this.hydrator.channelPerms(this.guildId, this.appId, body.channel_id);

  if (!API.hasPerm(perms, PermissionFlagsBits.MuteMembers)) {
   return this.createError(
    { guildId: this.guildId, channelId: body.channel_id },
    {
     action: 'edit user voice state',
     detail: origin,
     debug: 1,
     message: reason,
     kind: RequestHandlerErrorKind.MissingPermission,
     permission: 'MuteMembers',
    },
    { errorMessage: 'Missing MuteMembers permission', error: new Error() },
   );
  }

  return this.base
   .editUserVoiceState(this.guildId, userId, body, { reason })
   .catch((err) =>
    this.createError(
     { guildId: this.guildId, channelId: body.channel_id },
     {
      action: 'edit user voice state',
      detail: origin,
      debug: -1,
      message: reason,
      kind: RequestHandlerErrorKind.RequestFailed,
     },
     { errorMessage: err.message, error: err },
    ),
   );
 }

 async editVoiceState(
  body: Parameters<DiscordVoiceAPI['editVoiceState']>[1],
  { origin, reason }: { origin: string; reason: string },
 ) {
  if (body?.request_to_speak_timestamp && body.channel_id) {
   const perms = await this.hydrator.channelPerms(this.guildId, this.appId, body.channel_id);

   if (!API.hasPerm(perms, PermissionFlagsBits.RequestToSpeak)) {
    return this.createError(
     { guildId: this.guildId, channelId: body.channel_id },
     {
      action: 'edit current user voice state',
      detail: origin,
      debug: 1,
      message: reason,
      kind: RequestHandlerErrorKind.MissingPermission,
      permission: 'RequestToSpeak',
     },
     { errorMessage: 'Missing RequestToSpeak permission', error: new Error() },
    );
   }
  }

  return this.base
   .editVoiceState(this.guildId, body)
   .catch((err) =>
    this.createError(
     { guildId: this.guildId },
     {
      action: 'edit current user voice state',
      detail: origin,
      debug: -1,
      message: reason,
      kind: RequestHandlerErrorKind.RequestFailed,
     },
     { errorMessage: err.message, error: err },
    ),
   );
 }
}
