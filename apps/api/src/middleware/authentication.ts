import { Authentication } from '@inzpro/api-contracts/middleware/authentication/api'
import {
  CurrentUser,
  SessionUser,
} from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Unauthenticated } from '@inzpro/api-contracts/middleware/authentication/errors'
import { Auth } from '@inzpro/auth'
import { Effect, Layer, Option, Schema } from 'effect'
import { Cookies, HttpEffect, HttpServerRequest, HttpServerResponse } from 'effect/http'

const unauthenticated = new Unauthenticated({
  type: 'unauthenticated',
  message: 'A valid session is required.',
})

export const readSession = (auth: Auth['Service']) =>
  Effect.gen(function* () {
    const request = yield* HttpServerRequest.HttpServerRequest

    const { headers, response: session } = yield* Effect.promise(() =>
      auth.api.getSession({ headers: new Headers(request.headers), returnHeaders: true }),
    )

    yield* HttpEffect.appendPreResponseHandler((_request, response) =>
      Effect.succeed(
        HttpServerResponse.mergeCookies(
          HttpServerResponse.setHeader(response, 'cache-control', 'private, no-store'),
          Cookies.fromSetCookie(headers.getSetCookie()),
        ),
      ),
    )

    const user =
      session === null
        ? Option.none()
        : yield* Schema.decodeEffect(SessionUser)({
            ...session.user,
            image: session.user.image ?? null,
          }).pipe(Effect.asSome)

    if (Option.isSome(user)) {
      yield* Effect.annotateCurrentSpan('user.id', user.value.id)
    }

    return user
  })

export const AuthenticationLive = Layer.effect(
  Authentication,
  Effect.gen(function* () {
    const auth = yield* Auth

    return Authentication.of(httpEffect =>
      Effect.gen(function* () {
        const user = yield* readSession(auth).pipe(Effect.mapError(() => unauthenticated))

        if (Option.isNone(user)) {
          return yield* unauthenticated
        }

        return yield* Effect.provideService(httpEffect, CurrentUser, user.value)
      }),
    )
  }),
)
