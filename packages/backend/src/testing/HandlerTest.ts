import { Authentication } from '@inzpro/api-contracts/middleware/authentication/api'
import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import {
  AccountReadLimit,
  AccountWriteLimit,
  AdminBootstrapLimit,
  PublicReadLimit,
  SubmissionAttemptLimit,
} from '@inzpro/api-contracts/middleware/rate-limit/api'
import { Email } from '@inzpro/domain/common/email'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect, Layer } from 'effect'
import { HttpRouter, HttpServer } from 'effect/http'
import * as InfrastructureBoundary from '~backend/runtime/http/InfrastructureBoundary.js'

const requestsOf = (userId: UserId) =>
  Layer.mergeAll(
    Layer.succeed(Authentication, httpEffect =>
      Effect.provideService(httpEffect, CurrentUser, {
        id: userId,
        email: Email.make('learner@example.com'),
        name: 'Learner',
        image: null,
      }),
    ),
    Layer.succeed(AccountReadLimit, httpEffect => httpEffect),
    Layer.succeed(AccountWriteLimit, httpEffect => httpEffect),
    Layer.succeed(AdminBootstrapLimit, httpEffect => httpEffect),
    Layer.succeed(PublicReadLimit, httpEffect => httpEffect),
    Layer.succeed(SubmissionAttemptLimit, httpEffect => httpEffect),
    InfrastructureBoundary.layer,
    HttpServer.layerServices,
  )

export const signedInHandlers = <A, E, R, P, PE, PR>(
  userId: UserId,
  handlers: Layer.Layer<A, E, R>,
  ports: Layer.Layer<P, PE, PR>,
) =>
  handlers.pipe(
    HttpRouter.provideRequest(ports),
    Layer.provideMerge(Layer.mergeAll(ports, requestsOf(userId))),
  )
