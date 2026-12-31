import type { logger as Logger } from '@ayako/utility';
import { OAuth2API as DiscordOAuth2API, Routes } from '@discordjs/core';
import { makeURLSearchParams } from '@discordjs/rest';

import { RequestHandlerErrorKind } from '../types/index.js';

import API from './API.js';

const withoutBody = (error: Error): Error => {
 Reflect.deleteProperty(error, 'requestBody');
 return error;
};

export default class OAuth2API extends API {
 base: DiscordOAuth2API;

 constructor(token: string, logger: typeof Logger, guildId: string) {
  super(token, logger, guildId);

  this.base = new DiscordOAuth2API(this.rest);
 }

 generateAuthorizationURL(options: Parameters<DiscordOAuth2API['generateAuthorizationURL']>[0]) {
  return this.base.generateAuthorizationURL(options);
 }

 tokenExchange(
  body: Parameters<DiscordOAuth2API['tokenExchange']>[0],
  { origin, reason }: { origin: string; reason: string },
 ) {
  return this.base
   .tokenExchange(body)
   .catch((err) =>
    this.createError(
     { applicationId: this.appId, guildId: undefined },
     {
      action: 'exchange OAuth2 token',
      detail: origin,
      debug: -1,
      message: reason,
      kind: RequestHandlerErrorKind.RequestFailed,
     },
     { errorMessage: err.message, error: withoutBody(err) },
    ),
   );
 }

 refreshToken(
  body: Parameters<DiscordOAuth2API['refreshToken']>[0],
  { origin, reason }: { origin: string; reason: string },
 ) {
  return this.base
   .refreshToken(body)
   .catch((err) =>
    this.createError(
     { applicationId: this.appId, guildId: undefined },
     {
      action: 'refresh OAuth2 token',
      detail: origin,
      debug: -1,
      message: reason,
      kind: RequestHandlerErrorKind.RequestFailed,
     },
     { errorMessage: err.message, error: withoutBody(err) },
    ),
   );
 }

 getToken(
  body: Parameters<DiscordOAuth2API['getToken']>[0],
  { origin, reason }: { origin: string; reason: string },
 ) {
  return this.base
   .getToken(body)
   .catch((err) =>
    this.createError(
     { applicationId: this.appId, guildId: undefined },
     {
      action: 'get OAuth2 token',
      detail: origin,
      debug: -1,
      message: reason,
      kind: RequestHandlerErrorKind.RequestFailed,
     },
     { errorMessage: err.message, error: withoutBody(err) },
    ),
   );
 }

 getCurrentBotApplicationInformation({ origin, reason }: { origin: string; reason: string }) {
  return this.base
   .getCurrentBotApplicationInformation()
   .catch((err) =>
    this.createError(
     { applicationId: this.appId, guildId: undefined },
     {
      action: 'get current bot application info',
      detail: origin,
      debug: -1,
      message: reason,
      kind: RequestHandlerErrorKind.RequestFailed,
     },
     { errorMessage: err.message, error: err },
    ),
   );
 }

 getCurrentAuthorizationInformation({ origin, reason }: { origin: string; reason: string }) {
  return this.base.getCurrentAuthorizationInformation().catch((err) =>
   this.createError(
    { applicationId: this.appId, guildId: undefined },
    {
     action: 'get current authorization info',
     detail: origin,
     debug: -1,
     message: reason,
     kind: RequestHandlerErrorKind.RequestFailed,
    },
    { errorMessage: err.message, error: err },
   ),
  );
 }

 revokeToken(
  client: { id: string; secret: string },
  body: Parameters<DiscordOAuth2API['revokeToken']>[2],
  { origin, reason }: { origin: string; reason: string },
 ) {
  return this.rest
   .post(Routes.oauth2TokenRevocation(), {
    auth: false,
    passThroughBody: true,
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: makeURLSearchParams({ ...body, client_id: client.id, client_secret: client.secret }),
   })
   .then(() => undefined)
   .catch((err) =>
    this.createError(
     { applicationId: client.id, guildId: undefined },
     {
      action: 'revoke OAuth2 token',
      detail: origin,
      debug: -1,
      message: reason,
      kind: RequestHandlerErrorKind.RequestFailed,
      silent: err.code === 'invalid_client',
     },
     { errorMessage: err.message, error: withoutBody(err) },
    ),
   );
 }
}
