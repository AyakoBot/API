import { type Cache, type logger as Logger } from '@ayako/utility';
import { type ChannelsAPI, PermissionFlagsBits } from '@discordjs/core';
import type { REST } from '@discordjs/rest';

import {
 type EmojiResolvable,
 type PermissionName,
 RequestHandlerErrorKind,
} from '../types/index.js';

import API from './API.js';
import PermissionHydrator from './PermissionHydrator.js';

type Disallowed = {
 response: false;
 debug: number;
 message: string;
 kind: RequestHandlerErrorKind;
 permission?: PermissionName;
};
type Allowed = { response: true; debug: number };

export default class PermissionUtility {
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

 async canCreateMessage(
  guildId: string,
  channelId: string,
  payload: Parameters<ChannelsAPI['createMessage']>[1],
 ): Promise<Disallowed | Allowed> {
  const perms = await this.hydrator.channelPerms(guildId, this.botId, channelId);

  if (!API.hasPerm(perms, PermissionFlagsBits.ViewChannel)) {
   return {
    response: false,
    debug: 1,
    message: 'Missing ViewChannel permission',
    kind: RequestHandlerErrorKind.MissingPermission,
    permission: 'ViewChannel',
   };
  }

  if (!API.hasPerm(perms, PermissionFlagsBits.SendMessages)) {
   return {
    response: false,
    debug: 2,
    message: 'Missing SendMessages permission',
    kind: RequestHandlerErrorKind.MissingPermission,
    permission: 'SendMessages',
   };
  }

  if (payload.message_reference && !API.hasPerm(perms, PermissionFlagsBits.ReadMessageHistory)) {
   return {
    response: false,
    debug: 3,
    message: 'Missing ReadMessageHistory permission for message reference',
    kind: RequestHandlerErrorKind.MissingPermission,
    permission: 'ReadMessageHistory',
   };
  }

  if (payload.tts && !API.hasPerm(perms, PermissionFlagsBits.SendTTSMessages)) {
   return {
    response: false,
    debug: 4,
    message: 'Missing SendTTSMessages permission',
    kind: RequestHandlerErrorKind.MissingPermission,
    permission: 'SendTTSMessages',
   };
  }

  if (payload.embeds?.length && !API.hasPerm(perms, PermissionFlagsBits.EmbedLinks)) {
   return {
    response: false,
    debug: 5,
    message: 'Missing EmbedLinks permission',
    kind: RequestHandlerErrorKind.MissingPermission,
    permission: 'EmbedLinks',
   };
  }

  if (
   (payload.files?.length || payload.attachments?.length) &&
   !API.hasPerm(perms, PermissionFlagsBits.AttachFiles)
  ) {
   return {
    response: false,
    debug: 6,
    message: 'Missing AttachFiles permission',
    kind: RequestHandlerErrorKind.MissingPermission,
    permission: 'AttachFiles',
   };
  }

  if (payload.sticker_ids?.length && !API.hasPerm(perms, PermissionFlagsBits.UseExternalStickers)) {
   return {
    response: false,
    debug: 7,
    message: 'Missing UseExternalStickers permission',
    kind: RequestHandlerErrorKind.MissingPermission,
    permission: 'UseExternalStickers',
   };
  }

  if (payload.poll && !API.hasPerm(perms, PermissionFlagsBits.SendPolls)) {
   return {
    response: false,
    debug: 8,
    message: 'Missing SendPolls permission',
    kind: RequestHandlerErrorKind.MissingPermission,
    permission: 'SendPolls',
   };
  }

  return { response: true, debug: 9 };
 }

 async canEditMessage(
  guildId: string,
  channelId: string,
  authorId: string | undefined,
 ): Promise<Disallowed | Allowed> {
  const perms = await this.hydrator.channelPerms(guildId, this.botId, channelId);

  if (!API.hasPerm(perms, PermissionFlagsBits.ViewChannel)) {
   return {
    response: false,
    debug: 1,
    message: 'Missing ViewChannel permission',
    kind: RequestHandlerErrorKind.MissingPermission,
    permission: 'ViewChannel',
   };
  }

  if (authorId && authorId !== this.botId) {
   return {
    response: false,
    debug: 2,
    message: 'Cannot edit message not sent by the bot',
    kind: RequestHandlerErrorKind.Refused,
   };
  }

  return { response: true, debug: 3 };
 }

 async canGetMessageReactions(guildId: string, channelId: string): Promise<Disallowed | Allowed> {
  const perms = await this.hydrator.channelPerms(guildId, this.botId, channelId);

  if (!API.hasPerm(perms, PermissionFlagsBits.ReadMessageHistory)) {
   return {
    response: false,
    debug: 1,
    message: 'Missing ReadMessageHistory permission',
    kind: RequestHandlerErrorKind.MissingPermission,
    permission: 'ReadMessageHistory',
   };
  }

  if (!API.hasPerm(perms, PermissionFlagsBits.ViewChannel)) {
   return {
    response: false,
    debug: 2,
    message: 'Missing ViewChannel permission',
    kind: RequestHandlerErrorKind.MissingPermission,
    permission: 'ViewChannel',
   };
  }

  return { response: true, debug: 3 };
 }

 async canReactWithExternalEmojis(
  guildId: string,
  channelId: string,
 ): Promise<Disallowed | Allowed> {
  const perms = await this.hydrator.channelPerms(guildId, this.botId, channelId);

  if (!API.hasPerm(perms, PermissionFlagsBits.UseExternalEmojis)) {
   return {
    response: false,
    debug: 1,
    message: 'Missing UseExternalEmojis permission',
    kind: RequestHandlerErrorKind.MissingPermission,
    permission: 'UseExternalEmojis',
   };
  }

  return { response: true, debug: 2 };
 }

 async canDeleteChannel(guildId: string, channelId: string): Promise<Disallowed | Allowed> {
  const thread = await this.cache.threads.get(channelId);
  return this.canManage(guildId, channelId, thread ? 'ManageThreads' : 'ManageChannels');
 }

 private async canManage(
  guildId: string,
  channelId: string,
  permission: 'ManageChannels' | 'ManageThreads' | null,
 ): Promise<Disallowed | Allowed> {
  const perms = await this.hydrator.channelPerms(guildId, this.botId, channelId);

  if (!API.hasPerm(perms, PermissionFlagsBits.ViewChannel)) {
   return {
    response: false,
    debug: 1,
    message: 'Missing ViewChannel permission',
    kind: RequestHandlerErrorKind.MissingPermission,
    permission: 'ViewChannel',
   };
  }

  if (permission && !API.hasPerm(perms, PermissionFlagsBits[permission])) {
   return {
    response: false,
    debug: 2,
    message: `Missing ${permission} permission`,
    kind: RequestHandlerErrorKind.MissingPermission,
    permission,
   };
  }

  return { response: true, debug: 3 };
 }

 async canDeleteMessageReaction(guildId: string, channelId: string): Promise<Disallowed | Allowed> {
  return this.canGetMessageReactions(guildId, channelId);
 }

 async canDeleteAllMessageReactions(
  guildId: string,
  channelId: string,
 ): Promise<Disallowed | Allowed> {
  return this.canGetMessages(guildId, channelId);
 }

 async canDeleteAllMessageReactionsForEmoji(
  guildId: string,
  channelId: string,
 ): Promise<Disallowed | Allowed> {
  return this.canGetMessages(guildId, channelId);
 }

 async canAddMessageReaction(
  guildId: string,
  channelId: string,
  emoji: EmojiResolvable,
 ): Promise<Disallowed | Allowed> {
  const perms = await this.hydrator.channelPerms(guildId, this.botId, channelId);

  if (!API.hasPerm(perms, PermissionFlagsBits.AddReactions)) {
   return {
    response: false,
    debug: 1,
    message: 'Missing AddReactions permission',
    kind: RequestHandlerErrorKind.MissingPermission,
    permission: 'AddReactions',
   };
  }

  if (!API.hasPerm(perms, PermissionFlagsBits.ReadMessageHistory)) {
   return {
    response: false,
    debug: 2,
    message: 'Missing ReadMessageHistory permission',
    kind: RequestHandlerErrorKind.MissingPermission,
    permission: 'ReadMessageHistory',
   };
  }

  if (!API.hasPerm(perms, PermissionFlagsBits.ViewChannel)) {
   return {
    response: false,
    debug: 3,
    message: 'Missing ViewChannel permission',
    kind: RequestHandlerErrorKind.MissingPermission,
    permission: 'ViewChannel',
   };
  }

  if (!emoji.includes(':')) return { response: true, debug: 4 };

  if (!API.hasPerm(perms, PermissionFlagsBits.UseExternalEmojis)) {
   return {
    response: false,
    debug: 5,
    message: 'Missing UseExternalEmojis permission',
    kind: RequestHandlerErrorKind.MissingPermission,
    permission: 'UseExternalEmojis',
   };
  }

  return { response: true, debug: 6 };
 }

 async canEdit(guildId: string, channelId: string): Promise<Disallowed | Allowed> {
  const thread = await this.cache.threads.get(channelId);
  if (!thread) return this.canManage(guildId, channelId, 'ManageChannels');

  const isOwn = thread.owner_id === this.botId;
  return this.canManage(guildId, channelId, isOwn ? null : 'ManageThreads');
 }

 async canGetMessages(guildId: string, channelId: string): Promise<Disallowed | Allowed> {
  const perms = await this.hydrator.channelPerms(guildId, this.botId, channelId);

  if (!API.hasPerm(perms, PermissionFlagsBits.ViewChannel)) {
   return {
    response: false,
    debug: 1,
    message: 'Missing ViewChannel permission',
    kind: RequestHandlerErrorKind.MissingPermission,
    permission: 'ViewChannel',
   };
  }

  if (!API.hasPerm(perms, PermissionFlagsBits.ReadMessageHistory)) {
   return {
    response: false,
    debug: 2,
    message: 'Missing ReadMessageHistory permission',
    kind: RequestHandlerErrorKind.MissingPermission,
    permission: 'ReadMessageHistory',
   };
  }

  return { response: true, debug: 3 };
 }

 async canShowTyping(guildId: string, channelId: string): Promise<Disallowed | Allowed> {
  return this.canGetMessages(guildId, channelId);
 }

 async canGetPins(guildId: string, channelId: string): Promise<Disallowed | Allowed> {
  return this.canGetMessages(guildId, channelId);
 }

 async canPinMessage(guildId: string, channelId: string): Promise<Disallowed | Allowed> {
  const perms = await this.hydrator.channelPerms(guildId, this.botId, channelId);

  if (!API.hasPerm(perms, PermissionFlagsBits.ViewChannel)) {
   return {
    response: false,
    debug: 1,
    message: 'Missing ViewChannel permission',
    kind: RequestHandlerErrorKind.MissingPermission,
    permission: 'ViewChannel',
   };
  }

  if (!API.hasPerm(perms, PermissionFlagsBits.ManageMessages)) {
   return {
    response: false,
    debug: 2,
    message: 'Missing ManageMessages permission',
    kind: RequestHandlerErrorKind.MissingPermission,
    permission: 'ManageMessages',
   };
  }

  return { response: true, debug: 3 };
 }

 async canUnpinMessage(guildId: string, channelId: string): Promise<Disallowed | Allowed> {
  return this.canPinMessage(guildId, channelId);
 }

 async canDeleteMessage(
  guildId: string,
  channelId: string,
  authorId: string | undefined,
 ): Promise<Disallowed | Allowed> {
  const perms = await this.hydrator.channelPerms(guildId, this.botId, channelId);

  if (!API.hasPerm(perms, PermissionFlagsBits.ViewChannel)) {
   return {
    response: false,
    debug: 1,
    message: 'Missing ViewChannel permission',
    kind: RequestHandlerErrorKind.MissingPermission,
    permission: 'ViewChannel',
   };
  }

  if (
   authorId &&
   authorId !== this.botId &&
   !API.hasPerm(perms, PermissionFlagsBits.ManageMessages)
  ) {
   return {
    response: false,
    debug: 2,
    message: 'Missing ManageMessages permission to delete messages from other users',
    kind: RequestHandlerErrorKind.MissingPermission,
    permission: 'ManageMessages',
   };
  }

  return { response: true, debug: 3 };
 }

 async canBulkDeleteMessages(guildId: string, channelId: string): Promise<Disallowed | Allowed> {
  const perms = await this.hydrator.channelPerms(guildId, this.botId, channelId);

  if (!API.hasPerm(perms, PermissionFlagsBits.ViewChannel)) {
   return {
    response: false,
    debug: 1,
    message: 'Missing ViewChannel permission',
    kind: RequestHandlerErrorKind.MissingPermission,
    permission: 'ViewChannel',
   };
  }

  if (!API.hasPerm(perms, PermissionFlagsBits.ReadMessageHistory)) {
   return {
    response: false,
    debug: 2,
    message: 'Missing ReadMessageHistory permission',
    kind: RequestHandlerErrorKind.MissingPermission,
    permission: 'ReadMessageHistory',
   };
  }

  if (!API.hasPerm(perms, PermissionFlagsBits.ManageMessages)) {
   return {
    response: false,
    debug: 3,
    message: 'Missing ManageMessages permission',
    kind: RequestHandlerErrorKind.MissingPermission,
    permission: 'ManageMessages',
   };
  }

  return { response: true, debug: 4 };
 }

 async canCrosspostMessage(
  guildId: string,
  channelId: string,
  authorId: string | undefined,
 ): Promise<Disallowed | Allowed> {
  const perms = await this.hydrator.channelPerms(guildId, this.botId, channelId);

  if (!API.hasPerm(perms, PermissionFlagsBits.ViewChannel)) {
   return {
    response: false,
    debug: 1,
    message: 'Missing ViewChannel permission',
    kind: RequestHandlerErrorKind.MissingPermission,
    permission: 'ViewChannel',
   };
  }

  if (authorId === this.botId) {
   if (!API.hasPerm(perms, PermissionFlagsBits.SendMessages)) {
    return {
     response: false,
     debug: 2,
     message: 'Missing SendMessages permission',
     kind: RequestHandlerErrorKind.MissingPermission,
     permission: 'SendMessages',
    };
   }
  } else {
   if (!API.hasPerm(perms, PermissionFlagsBits.ManageMessages)) {
    return {
     response: false,
     debug: 3,
     message: 'Missing ManageMessages permission to crosspost messages from other users',
     kind: RequestHandlerErrorKind.MissingPermission,
     permission: 'ManageMessages',
    };
   }
  }

  return { response: true, debug: 4 };
 }

 async canFollowAnnouncements(guildId: string, channelId: string): Promise<Disallowed | Allowed> {
  const perms = await this.hydrator.channelPerms(guildId, this.botId, channelId);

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

 async canCreateInvite(guildId: string, channelId: string): Promise<Disallowed | Allowed> {
  const perms = await this.hydrator.channelPerms(guildId, this.botId, channelId);

  if (!API.hasPerm(perms, PermissionFlagsBits.CreateInstantInvite)) {
   return {
    response: false,
    debug: 1,
    message: 'Missing CreateInstantInvite permission',
    kind: RequestHandlerErrorKind.MissingPermission,
    permission: 'CreateInstantInvite',
   };
  }

  return { response: true, debug: 2 };
 }

 async canGetInvites(guildId: string, channelId: string): Promise<Disallowed | Allowed> {
  const perms = await this.hydrator.channelPerms(guildId, this.botId, channelId);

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

 async canCreateThread(
  guildId: string,
  channelId: string,
  isPrivate: boolean,
 ): Promise<Disallowed | Allowed> {
  const perms = await this.hydrator.channelPerms(guildId, this.botId, channelId);

  if (!API.hasPerm(perms, PermissionFlagsBits.ViewChannel)) {
   return {
    response: false,
    debug: 1,
    message: 'Missing ViewChannel permission',
    kind: RequestHandlerErrorKind.MissingPermission,
    permission: 'ViewChannel',
   };
  }

  if (isPrivate) {
   if (!API.hasPerm(perms, PermissionFlagsBits.CreatePrivateThreads)) {
    return {
     response: false,
     debug: 2,
     message: 'Missing CreatePrivateThreads permission',
     kind: RequestHandlerErrorKind.MissingPermission,
     permission: 'CreatePrivateThreads',
    };
   }
  } else {
   if (!API.hasPerm(perms, PermissionFlagsBits.CreatePublicThreads)) {
    return {
     response: false,
     debug: 3,
     message: 'Missing CreatePublicThreads permission',
     kind: RequestHandlerErrorKind.MissingPermission,
     permission: 'CreatePublicThreads',
    };
   }
  }

  return { response: true, debug: 4 };
 }

 async canCreateForumThread(
  guildId: string,
  channelId: string,
  payload: Parameters<ChannelsAPI['createForumThread']>[1],
 ): Promise<Disallowed | Allowed> {
  const perms = await this.hydrator.channelPerms(guildId, this.botId, channelId);

  if (!API.hasPerm(perms, PermissionFlagsBits.ViewChannel)) {
   return {
    response: false,
    debug: 1,
    message: 'Missing ViewChannel permission',
    kind: RequestHandlerErrorKind.MissingPermission,
    permission: 'ViewChannel',
   };
  }

  if (!API.hasPerm(perms, PermissionFlagsBits.SendMessages)) {
   return {
    response: false,
    debug: 2,
    message: 'Missing SendMessages permission',
    kind: RequestHandlerErrorKind.MissingPermission,
    permission: 'SendMessages',
   };
  }

  if (!API.hasPerm(perms, PermissionFlagsBits.CreatePublicThreads)) {
   return {
    response: false,
    debug: 3,
    message: 'Missing CreatePublicThreads permission',
    kind: RequestHandlerErrorKind.MissingPermission,
    permission: 'CreatePublicThreads',
   };
  }

  if (payload.message?.embeds?.length && !API.hasPerm(perms, PermissionFlagsBits.EmbedLinks)) {
   return {
    response: false,
    debug: 4,
    message: 'Missing EmbedLinks permission',
    kind: RequestHandlerErrorKind.MissingPermission,
    permission: 'EmbedLinks',
   };
  }

  if (
   payload.message?.attachments?.length &&
   !API.hasPerm(perms, PermissionFlagsBits.AttachFiles)
  ) {
   return {
    response: false,
    debug: 5,
    message: 'Missing AttachFiles permission',
    kind: RequestHandlerErrorKind.MissingPermission,
    permission: 'AttachFiles',
   };
  }

  if (
   payload.message?.sticker_ids?.length &&
   !API.hasPerm(perms, PermissionFlagsBits.UseExternalStickers)
  ) {
   return {
    response: false,
    debug: 6,
    message: 'Missing UseExternalStickers permission',
    kind: RequestHandlerErrorKind.MissingPermission,
    permission: 'UseExternalStickers',
   };
  }

  return { response: true, debug: 7 };
 }

 async canGetArchivedThreads(
  guildId: string,
  channelId: string,
  isPrivate: boolean,
 ): Promise<Disallowed | Allowed> {
  const perms = await this.hydrator.channelPerms(guildId, this.botId, channelId);

  if (!API.hasPerm(perms, PermissionFlagsBits.ReadMessageHistory)) {
   return {
    response: false,
    debug: 1,
    message: 'Missing ReadMessageHistory permission',
    kind: RequestHandlerErrorKind.MissingPermission,
    permission: 'ReadMessageHistory',
   };
  }

  if (isPrivate && !API.hasPerm(perms, PermissionFlagsBits.ManageThreads)) {
   return {
    response: false,
    debug: 2,
    message: 'Missing ManageThreads permission for private archived threads',
    kind: RequestHandlerErrorKind.MissingPermission,
    permission: 'ManageThreads',
   };
  }

  return { response: true, debug: 3 };
 }

 async canGetJoinedPrivateArchivedThreads(
  guildId: string,
  channelId: string,
 ): Promise<Disallowed | Allowed> {
  const perms = await this.hydrator.channelPerms(guildId, this.botId, channelId);

  if (!API.hasPerm(perms, PermissionFlagsBits.ReadMessageHistory)) {
   return {
    response: false,
    debug: 1,
    message: 'Missing ReadMessageHistory permission',
    kind: RequestHandlerErrorKind.MissingPermission,
    permission: 'ReadMessageHistory',
   };
  }

  return { response: true, debug: 2 };
 }

 async canCreateWebhook(guildId: string, channelId: string): Promise<Disallowed | Allowed> {
  const perms = await this.hydrator.channelPerms(guildId, this.botId, channelId);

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

 async canGetWebhooks(guildId: string, channelId: string): Promise<Disallowed | Allowed> {
  return this.canCreateWebhook(guildId, channelId);
 }

 async canEditPermissionOverwrite(
  guildId: string,
  channelId: string,
 ): Promise<Disallowed | Allowed> {
  const perms = await this.hydrator.channelPerms(guildId, this.botId, channelId);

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

 async canDeletePermissionOverwrite(
  guildId: string,
  channelId: string,
 ): Promise<Disallowed | Allowed> {
  return this.canEditPermissionOverwrite(guildId, channelId);
 }

 async canSendSoundboardSound(
  guildId: string,
  channelId: string,
  sourceGuildId: string | undefined,
 ): Promise<Disallowed | Allowed> {
  const perms = await this.hydrator.channelPerms(guildId, this.botId, channelId);

  if (!API.hasPerm(perms, PermissionFlagsBits.Connect)) {
   return {
    response: false,
    debug: 1,
    message: 'Missing Connect permission',
    kind: RequestHandlerErrorKind.MissingPermission,
    permission: 'Connect',
   };
  }

  if (!API.hasPerm(perms, PermissionFlagsBits.Speak)) {
   return {
    response: false,
    debug: 2,
    message: 'Missing Speak permission',
    kind: RequestHandlerErrorKind.MissingPermission,
    permission: 'Speak',
   };
  }

  if (!API.hasPerm(perms, PermissionFlagsBits.UseSoundboard)) {
   return {
    response: false,
    debug: 3,
    message: 'Missing UseSoundboard permission',
    kind: RequestHandlerErrorKind.MissingPermission,
    permission: 'UseSoundboard',
   };
  }

  if (
   sourceGuildId &&
   sourceGuildId !== guildId &&
   !API.hasPerm(perms, PermissionFlagsBits.UseExternalSounds)
  ) {
   return {
    response: false,
    debug: 4,
    message: 'Missing UseExternalSounds permission for sounds from other servers',
    kind: RequestHandlerErrorKind.MissingPermission,
    permission: 'UseExternalSounds',
   };
  }

  return { response: true, debug: 5 };
 }
}
