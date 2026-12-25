import { type Cache, type logger as Logger } from '@ayako/utility';
import {
 ThreadsAPI as DiscordThreadsAPI,
 PermissionFlagsBits,
 type Snowflake,
} from '@discordjs/core';

import { RequestHandlerErrorKind } from '../types/index.js';

import API from './API.js';
import PermissionHydrator from './PermissionHydrator.js';

export default class ThreadsAPI extends API {
 base: DiscordThreadsAPI;
 private cache: Cache;
 private hydrator: PermissionHydrator;

 constructor(token: string, logger: typeof Logger, guildId: string, cache: Cache) {
  super(token, logger, guildId);

  this.base = new DiscordThreadsAPI(this.rest);
  this.cache = cache;
  this.hydrator = new PermissionHydrator(cache, this.rest);
 }

 join(threadId: Snowflake, { origin, reason }: { origin: string; reason: string }) {
  return this.base
   .join(threadId)
   .catch((err) =>
    this.createError(
     { guildId: this.guildId, channelId: threadId },
     {
      action: 'join thread',
      detail: origin,
      debug: -1,
      message: reason,
      kind: RequestHandlerErrorKind.RequestFailed,
     },
     { errorMessage: err.message, error: err },
    ),
   );
 }

 async addMember(
  threadId: Snowflake,
  userId: Snowflake,
  { origin, reason }: { origin: string; reason: string },
 ) {
  const perms = await this.hydrator.channelPerms(this.guildId, this.appId, threadId);

  if (!API.hasPerm(perms, PermissionFlagsBits.SendMessagesInThreads)) {
   return this.createError(
    { guildId: this.guildId, channelId: threadId },
    {
     action: 'add thread member',
     detail: origin,
     debug: 1,
     message: reason,
     kind: RequestHandlerErrorKind.MissingPermission,
     permission: 'SendMessagesInThreads',
    },
    { errorMessage: 'Missing SendMessagesInThreads permission', error: new Error() },
   );
  }

  return this.base
   .addMember(threadId, userId)
   .catch((err) =>
    this.createError(
     { guildId: this.guildId, channelId: threadId },
     {
      action: 'add thread member',
      detail: origin,
      debug: -1,
      message: reason,
      kind: RequestHandlerErrorKind.RequestFailed,
     },
     { errorMessage: err.message, error: err },
    ),
   );
 }

 leave(threadId: Snowflake, { origin, reason }: { origin: string; reason: string }) {
  return this.base
   .leave(threadId)
   .catch((err) =>
    this.createError(
     { guildId: this.guildId, channelId: threadId },
     {
      action: 'leave thread',
      detail: origin,
      debug: -1,
      message: reason,
      kind: RequestHandlerErrorKind.RequestFailed,
     },
     { errorMessage: err.message, error: err },
    ),
   );
 }

 async removeMember(
  threadId: Snowflake,
  userId: Snowflake,
  { origin, reason }: { origin: string; reason: string },
 ) {
  const perms = await this.hydrator.channelPerms(this.guildId, this.appId, threadId);

  if (!API.hasPerm(perms, PermissionFlagsBits.ManageThreads)) {
   return this.createError(
    { guildId: this.guildId, channelId: threadId },
    {
     action: 'remove thread member',
     detail: origin,
     debug: 1,
     message: reason,
     kind: RequestHandlerErrorKind.MissingPermission,
     permission: 'ManageThreads',
    },
    { errorMessage: 'Missing ManageThreads permission', error: new Error() },
   );
  }

  return this.base
   .removeMember(threadId, userId)
   .catch((err) =>
    this.createError(
     { guildId: this.guildId, channelId: threadId },
     {
      action: 'remove thread member',
      detail: origin,
      debug: -1,
      message: reason,
      kind: RequestHandlerErrorKind.RequestFailed,
     },
     { errorMessage: err.message, error: err },
    ),
   );
 }

 getMember(
  threadId: Snowflake,
  userId: Snowflake,
  { origin, reason }: { origin: string; reason: string },
 ) {
  return this.base
   .getMember(threadId, userId)
   .then((res) => {
    this.cache.threadMembers.set(res, this.guildId);
    return this.cache.threadMembers.apiToR(res, this.guildId);
   })
   .catch((err) =>
    this.createError(
     { guildId: this.guildId, channelId: threadId },
     {
      action: 'get thread member',
      detail: origin,
      debug: -1,
      message: reason,
      kind: RequestHandlerErrorKind.RequestFailed,
     },
     { errorMessage: err.message, error: err },
    ),
   );
 }

 getAllMembers(threadId: Snowflake, { origin, reason }: { origin: string; reason: string }) {
  return this.base
   .getAllMembers(threadId)
   .then((res) => {
    res.forEach((r) => {
     this.cache.threadMembers.set(r, this.guildId);
    });

    return res.map((r) => this.cache.threadMembers.apiToR(r, this.guildId));
   })
   .catch((err) =>
    this.createError(
     { guildId: this.guildId, channelId: threadId },
     {
      action: 'get all thread members',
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
