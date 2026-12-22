import { httpStatus } from '@inzpro/api-contracts/utils/http-status'
import { Effect, Option } from 'effect'
import { HttpMethod, HttpServerRequest, HttpServerResponse } from 'effect/http'

export const fromBoundedWebHandler = (handler: (request: Request) => Promise<Response>) =>
  Effect.gen(function* () {
    const httpServerRequest = yield* HttpServerRequest.HttpServerRequest
    const url = HttpServerRequest.toURL(httpServerRequest)

    if (Option.isNone(url)) {
      return HttpServerResponse.empty({ status: httpStatus.badRequest })
    }

    // EXTERNAL: a Web request made from the raw stream is read by its handler, which skips the body size limit.
    const body = HttpMethod.hasBody(httpServerRequest.method)
      ? yield* httpServerRequest.arrayBuffer
      : null

    const response = yield* Effect.promise(signal =>
      handler(
        new Request(url.value, {
          method: httpServerRequest.method,
          headers: new Headers(httpServerRequest.headers),
          body,
          signal,
        }),
      ),
    )

    return HttpServerResponse.fromWeb(response)
  })
