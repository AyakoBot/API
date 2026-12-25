import {
 type Options,
 type PermissionName,
 RequestHandlerErrorKind,
 type RequestHandlerErrorType,
} from '../types/index.js';

export default class RequestHandlerError<T extends RequestHandlerErrorType> {
 options: Options<T>;

 action: string | null = null;
 detail: string | null = null;
 appId: string | null = null;

 reason: string | null = null;
 errorMessage: string | null = null;

 cause: string | null = null;
 error: Error | null = null;

 // -1 means the error originated from a failed API request
 // while a number hints at the failed validator index
 debug: -1 | number | null = null;

 silent: boolean = false;

 kind: RequestHandlerErrorKind = RequestHandlerErrorKind.RequestFailed;
 permission: PermissionName | null = null;

 constructor(options: Options<T>, message: string) {
  this.options = options;
  this.cause =
   'channelId' in options
    ? `Guild ID: ${options.guildId}, Channel ID: ${options.channelId}`
    : 'applicationId' in options
      ? `Application ID: ${options.applicationId}, Guild ID: ${options.guildId}`
      : 'webhookId' in options
        ? `Webhook ID: ${options.webhookId}`
        : 'interactionId' in options
          ? `Interaction ID: ${options.interactionId}`
          : 'inviteCode' in options
            ? `Invite Code: ${options.inviteCode}`
            : `Guild ID: ${options.guildId}`;
  this.errorMessage = message;
 }

 setAction(action: string) {
  this.action = action;
  return this;
 }

 setDetail(detail: string) {
  this.detail = detail;
  return this;
 }

 setDebug(debug: number) {
  this.debug = debug;
  return this;
 }

 setReason(reason: string) {
  this.reason = reason;
  return this;
 }

 setError(error: Error) {
  this.error = error;
  return this;
 }

 setAppId(appId: string) {
  this.appId = appId;
  return this;
 }

 setSilent(silent: boolean) {
  this.silent = silent;
  return this;
 }

 setKind(kind: RequestHandlerErrorKind) {
  this.kind = kind;
  return this;
 }

 setPermission(permission: PermissionName | null) {
  this.permission = permission;
  return this;
 }
}
