import { EventEmitter } from 'events';
import { inspect } from 'util';

import { type logger as Logger, getBotIdFromToken } from '@ayako/utility';
import { PermissionFlagsBits } from '@discordjs/core';
import type { REST } from '@discordjs/rest';

import type {
 Options,
 PermissionName,
 RequestHandlerErrorKind,
 RequestHandlerErrorType,
} from '../types/index.js';

import RequestHandlerError from './RequestHandlerError.js';
import { restFor } from './restFor.js';

export default abstract class API extends EventEmitter {
 rest: REST;
 protected appId: string;
 protected logger: typeof Logger;
 protected guildId: string;

 constructor(token: string, logger: typeof Logger, guildId: string) {
  super();
  this.rest = restFor(token);
  this.appId = getBotIdFromToken(token);
  this.logger = logger;
  this.guildId = guildId;
 }

 static hasPerm(permissions: bigint, permission: bigint): boolean {
  return (
   (permissions & permission) === permission ||
   (permissions & PermissionFlagsBits.Administrator) === PermissionFlagsBits.Administrator
  );
 }

 protected handleError<T extends RequestHandlerErrorType>(err: RequestHandlerError<T>) {
  this.logger.debug(
   `[PermissionUtility] Missing permission to ${err.action} in ${
    'channelId' in err.options
     ? `guild ${err.options.guildId}, channel ${err.options.channelId}`
     : 'applicationId' in err.options
       ? `application ${err.options.applicationId}, guild ${err.options.guildId}`
       : 'webhookId' in err.options
         ? `webhook ${err.options.webhookId}`
         : 'interactionId' in err.options
           ? `interaction ${err.options.interactionId}`
           : 'inviteCode' in err.options
             ? `invite ${err.options.inviteCode}`
             : `guild ${err.options.guildId}`
   }. Detail: ${err.detail}. Debug: ${err.debug}. Message: ${err.reason}. Error: ${err.errorMessage}`,
  );

  const log = err.silent ? this.logger.debug : this.logger.warn;
  log(err.errorMessage);
  log(err.action, err.detail, err.errorMessage, err.cause, err.debug);
  log(err.error?.message, err.error?.cause, err.error?.stack);
  if (err.errorMessage?.includes('50006')) this.logger.error(inspect(err));

  if (this.listenerCount('error') > 0) this.emit('error', err);
 }

 protected createError<T extends RequestHandlerErrorType>(
  options: Options<T>,
  {
   action,
   detail,
   debug,
   message,
   kind,
   permission,
   silent,
  }: {
   action: string;
   detail: string;
   debug: number;
   message: string;
   kind: RequestHandlerErrorKind;
   permission?: PermissionName;
   silent?: boolean;
  },
  { errorMessage, error }: { errorMessage: string; error: Error },
 ) {
  const err = new RequestHandlerError(options, errorMessage)
   .setAction(action)
   .setDetail(detail)
   .setDebug(debug)
   .setReason(message)
   .setDebug(debug)
   .setError(error)
   .setAppId(this.appId)
   .setSilent(silent ?? false)
   .setKind(kind)
   .setPermission(permission ?? null);

  this.handleError(err);

  return err;
 }
}
