import { Authentication } from '@inzpro/api-contracts/middleware/authentication/api'
import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Unauthenticated } from '@inzpro/api-contracts/middleware/authentication/errors'
import { SessionIdentity } from '@inzpro/api-contracts/modules/identity/responses'
import { Auth, isSessionRejected } from '@inzpro/auth'
import { Effect, Layer, Option, Schema } from 'effect'
import { Cookies, HttpEffect, HttpServerRequest, HttpServerResponse } from 'effect/http'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

const unauthenticated = new Unauthenticated()

const rejectedSession = { headers: new Headers(), response: null }

export const readSession = (auth: Auth['Service']) =>
  Effect.gen(function* () {
    const httpServerRequest = yield* HttpServerRequest.HttpServerRequest

    const { headers, response: session } = yield* Effect.promise(() =>
      auth.api
        .getSession({ headers: new Headers(httpServerRequest.headers), returnHeaders: true })
        .catch((error: Error) => {
          if (isSessionRejected(error)) {
            return rejectedSession
          }

          throw error
        }),
    )

    yield* HttpEffect.appendPreResponseHandler((_request, response) =>
      Effect.succeed(
        HttpServerResponse.mergeCookies(
          HttpServerResponse.setHeader(response, 'cache-control', 'private, no-store'),
          Cookies.fromSetCookie(headers.getSetCookie()),
        ),
      ),
    )

    if (session === null) {
      return Option.none()
    }

    const identity = yield* Schema.decodeEffect(SessionIdentity)({
      sessionId: session.session.id,
      user: { ...session.user, image: session.user.image ?? null },
    }).pipe(
      Effect.mapError(
        error => new InfrastructureError({ service: 'Authentication', cause: error._tag }),
      ),
    )

    yield* Effect.annotateCurrentSpan('user.id', identity.user.id)

    return Option.some(identity)
  })

export const layer = Layer.effect(
  Authentication,
  Effect.gen(function* () {
    const auth = yield* Auth

    return Authentication.of(httpEffect =>
      Effect.gen(function* () {
        const session = yield* readSession(auth).pipe(
          Effect.tapError(error =>
            Effect.logWarning('Stored session cannot be read').pipe(
              Effect.annotateLogs({ service: error.service, cause: error.cause }),
            ),
          ),
          Effect.mapError(() => unauthenticated),
        )

        if (Option.isNone(session)) {
          return yield* unauthenticated
        }

        return yield* Effect.provideService(httpEffect, CurrentUser, session.value.user)
      }),
    )
  }),
)
