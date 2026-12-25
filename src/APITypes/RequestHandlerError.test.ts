import assert from 'node:assert/strict';
import { test } from 'node:test';

import { RequestHandlerErrorKind } from '../types/index.js';

import RequestHandlerError from './RequestHandlerError.js';

test('a refusal carries its kind and permission', () => {
 const err = new RequestHandlerError({ guildId: 'g' }, 'Missing ManageWebhooks permission')
  .setKind(RequestHandlerErrorKind.MissingPermission)
  .setPermission('ManageWebhooks');
 assert.equal(err.kind, RequestHandlerErrorKind.MissingPermission);
 assert.equal(err.permission, 'ManageWebhooks');
});

test('an error without a declared kind counts as a failed request', () => {
 assert.equal(
  new RequestHandlerError({ guildId: 'g' }, 'x').kind,
  RequestHandlerErrorKind.RequestFailed,
 );
});
