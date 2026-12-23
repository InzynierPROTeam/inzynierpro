import { createServer, type ServerResponse } from 'node:http'

import { describe, expect, it } from '@effect/vitest'
import { bytesPerMebibyte } from '@inzpro/domain/common/bytes'
import { maxPdfUploadSize } from '@inzpro/domain/modules/learning-content/content-asset'
import {
  officialConsolidatedText,
  originalText,
} from '@inzpro/domain/modules/learning-content/document-edition'
import { EliIdentifier } from '@inzpro/domain/modules/learning-content/eli-identifier'
import {
  codeDocument,
  regulationDocument,
  statuteDocument,
} from '@inzpro/domain/modules/learning-content/reference-document'
import { DateTime, Effect, Fiber, Layer, Option, Predicate, Queue, type Schema } from 'effect'
import { FetchHttpClient, HttpClient, HttpClientRequest } from 'effect/http'
import { TestClock } from 'effect/testing'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { EliClient } from '../../application/ports/EliClient.js'
import { EliUnavailable } from '../../domain/EliErrors.js'
import * as HttpEliClient from './HttpEliClient.js'

const eliOrigin = 'https://api.sejm.gov.pl'
const identifier = EliIdentifier.make('DU/2024/725')
const original = EliIdentifier.make('DU/1994/414')
const amending = EliIdentifier.make('DU/2025/1080')
const actPath = `/eli/acts/${identifier}`

type Reply = (response: ServerResponse) => void

const replyWith =
  (body: string | Uint8Array, status = 200): Reply =>
  response => {
    response.writeHead(status).end(body)
  }

const refuseWith = (status: number) => replyWith('', status)

const hangUp: Reply = response => {
  response.writeHead(200, { 'content-length': '1000' })
  response.write('partial', () => response.destroy())
}

const stayingSilent: Reply = () => {}

const redirectTo =
  (location: (host: string) => string): Reply =>
  response => {
    response.writeHead(302, { location: location(response.req.headers.host ?? '') }).end()
  }

const sending =
  (size: number, { ending }: { readonly ending: boolean }): Reply =>
  response => {
    const chunk = new Uint8Array(bytesPerMebibyte)
    let remaining = size

    const send = () => {
      while (remaining > 0 && !response.destroyed) {
        const part = chunk.subarray(0, Math.min(remaining, chunk.length))

        remaining -= part.length

        if (!response.write(part)) {
          response.once('drain', send)

          return
        }
      }

      if (ending) {
        response.end()
      }
    }

    send()
  }

const inTurn = (...replies: ReadonlyArray<Reply>) => {
  let next = 0

  return (response: ServerResponse) => {
    const reply = replies[Math.min(next, replies.length - 1)]
    next += 1
    reply?.(response)
  }
}

type Read = (eliClient: (typeof EliClient)['Service']) => Effect.Effect<unknown, { _tag: string }>

const fakeEli = Effect.fnUntraced(function* (reply: Reply) {
  const requested: Array<string> = []
  const arrivals = yield* Queue.unbounded<string>()

  const server = yield* Effect.acquireRelease(
    Effect.callback<ReturnType<typeof createServer>>(resume => {
      const listening = createServer((request, response) => {
        Queue.offerUnsafe(arrivals, request.url ?? '')
        reply(response)
      })

      listening.listen(0, '127.0.0.1', () => resume(Effect.succeed(listening)))
    }),
    listening =>
      Effect.sync(() => {
        listening.closeAllConnections()
        listening.close()
      }),
  )

  const address = server.address()
  const port = Predicate.isObjectKeyword(address) && 'port' in address ? address.port : 0

  const httpClient = yield* HttpClient.HttpClient.pipe(
    Effect.map(
      HttpClient.mapRequest(request => {
        requested.push(request.url)

        return HttpClientRequest.setUrl(
          request,
          request.url.replace(eliOrigin, `http://127.0.0.1:${port}`),
        )
      }),
    ),
    Effect.provide(FetchHttpClient.layer),
  )

  const eliClient = yield* EliClient.pipe(
    Effect.provide(
      HttpEliClient.layer.pipe(Layer.provide(Layer.succeed(HttpClient.HttpClient, httpClient))),
    ),
  )

  return { eliClient, requested, arrivals }
})

const actResponse = (overrides: Record<string, Schema.Json> = {}) =>
  JSON.stringify({
    ELI: identifier,
    title: 'Prawo budowlane',
    type: 'Ustawa',
    displayAddress: 'Dz.U. 2024 poz. 725',
    textHTML: true,
    textPDF: true,
    promulgation: '2024-05-15',
    texts: [
      { type: 'O', fileName: 'D20240725.pdf' },
      { type: 'T', fileName: 'D20240725L.pdf' },
    ],
    ...overrides,
  })

const day = (date: string) => DateTime.makeUnsafe(date)

const publicationOf = Effect.fnUntraced(function* (overrides: Record<string, Schema.Json>) {
  const { eliClient } = yield* fakeEli(replyWith(actResponse(overrides)))

  return yield* eliClient.publication(identifier)
})

describe('HttpEliClient', () => {
  it.effect('reads a consolidated act with its original act, dates and official file', () =>
    Effect.gen(function* () {
      const { eliClient, requested } = yield* fakeEli(
        replyWith(
          actResponse({
            legalStatusDate: '2024-06-01',
            entryIntoForce: '2024-05-20',
            references: {
              'Tekst jednolity dla aktu': [{ id: original }],
              'Akty zmieniające': [
                { id: amending, date: '2025-01-01' },
                { id: amending, date: '2025-13-01' },
                { id: amending, date: null },
                { id: amending },
              ],
              'Akty zmienione': [{ id: original, date: '2024-05-15' }],
            },
          }),
        ),
      )

      expect(yield* eliClient.publication(identifier)).toEqual({
        metadata: {
          identifier,
          documentIdentifier: original,
          title: 'Prawo budowlane',
          label: 'Dz.U. 2024 poz. 725',
          documentKind: statuteDocument,
          textKind: officialConsolidatedText,
          effectiveFrom: day('2024-05-20'),
          stateDate: day('2024-06-01'),
          hasHtml: true,
          amendments: [
            { id: amending, date: Option.some(day('2025-01-01')) },
            { id: amending, date: Option.none() },
            { id: amending, date: Option.none() },
            { id: amending, date: Option.none() },
          ],
          amendedActs: [{ id: original, date: Option.some(day('2024-05-15')) }],
          promulgatedAt: day('2024-05-15'),
        },
        pdf: Option.some({ name: 'D20240725L.pdf', category: 'T' }),
      })
      expect(requested).toEqual([`${eliOrigin}${actPath}`])
    }),
  )

  it.effect('dates an original act by its promulgation and takes the published file', () =>
    Effect.gen(function* () {
      const { metadata, pdf } = yield* publicationOf({ legalStatusDate: null })

      expect(metadata).toMatchObject({
        documentIdentifier: identifier,
        textKind: originalText,
        effectiveFrom: day('2024-05-15'),
        stateDate: day('2024-05-15'),
        amendments: [],
        amendedActs: [],
      })
      expect(pdf).toEqual(Option.some({ name: 'D20240725.pdf', category: 'O' }))
    }),
  )

  it.effect('takes the published file of a consolidated act without an official one', () =>
    Effect.gen(function* () {
      const { pdf } = yield* publicationOf({
        texts: [{ type: 'O', fileName: 'D20240725.pdf' }],
        references: { 'Tekst jednolity dla aktu': [{ id: original }] },
      })

      expect(pdf).toEqual(Option.some({ name: 'D20240725.pdf', category: 'O' }))
    }),
  )

  it.effect.each<{ situation: string; overrides: Record<string, Schema.Json> }>([
    { situation: 'an act ELI has no PDF of', overrides: { textPDF: false } },
    {
      situation: 'a file with an unexpected name',
      overrides: { texts: [{ type: 'O', fileName: '../D20240725.pdf' }] },
    },
  ])('names no file for $situation', ({ overrides }) =>
    Effect.gen(function* () {
      const { pdf } = yield* publicationOf(overrides)

      expect(pdf).toEqual(Option.none())
    }),
  )

  it.effect.each([
    { type: 'Ustawa', kind: statuteDocument },
    { type: 'Rozporządzenie', kind: regulationDocument },
    { type: 'Obwieszczenie', kind: codeDocument },
  ])('reads $type as $kind', ({ type, kind }) =>
    Effect.gen(function* () {
      const { metadata } = yield* publicationOf({ type })

      expect(metadata.documentKind).toBe(kind)
    }),
  )

  it.effect.each([
    { situation: 'another act', body: actResponse({ ELI: original }) },
    { situation: 'an unexpected shape', body: actResponse({ promulgation: '2024-02-30' }) },
    { situation: 'no JSON', body: '<html>Maintenance</html>' },
  ])('refuses a response with $situation without asking again', ({ body }) =>
    Effect.gen(function* () {
      const { eliClient, requested } = yield* fakeEli(replyWith(body))
      const failure = yield* Effect.flip(eliClient.publication(identifier))

      expect(failure).toBeInstanceOf(InfrastructureError)
      expect(requested).toHaveLength(1)
    }),
  )

  it.effect('reads the HTML and the PDF of an act', () =>
    Effect.gen(function* () {
      const bytes = new TextEncoder().encode('%PDF-1.7')

      const { eliClient, requested } = yield* fakeEli(
        inTurn(replyWith('<div>Art. 1</div>'), replyWith(bytes)),
      )

      const html = yield* eliClient.html(identifier)
      const pdf = yield* eliClient.pdf(identifier, { name: 'D20240725L.pdf', category: 'T' })

      expect(html).toBe('<div>Art. 1</div>')
      expect(new Uint8Array(pdf)).toEqual(bytes)
      expect(requested).toEqual([
        `${eliOrigin}${actPath}/text.html`,
        `${eliOrigin}${actPath}/text/T/D20240725L.pdf`,
      ])
    }),
  )

  const officialFile = { name: 'D20240725.pdf', category: 'O' }

  it.live.each<{ response: string; limit: number; read: Read }>([
    {
      response: 'metadata',
      limit: 2 * bytesPerMebibyte,
      read: eliClient => eliClient.publication(identifier),
    },
    {
      response: 'HTML',
      limit: 20 * bytesPerMebibyte,
      read: eliClient => eliClient.html(identifier),
    },
    {
      response: 'PDF',
      limit: maxPdfUploadSize,
      read: eliClient => eliClient.pdf(identifier, officialFile),
    },
  ])('stops reading $response past its limit', ({ limit, read }) =>
    Effect.gen(function* () {
      const { eliClient, requested } = yield* fakeEli(sending(limit + 1, { ending: false }))
      const failure = yield* read(eliClient).pipe(Effect.asVoid, Effect.flip)

      expect(failure).toBeInstanceOf(InfrastructureError)
      expect(requested).toHaveLength(1)
    }),
  )

  it.live('takes a PDF of exactly the upload limit', () =>
    Effect.gen(function* () {
      const { eliClient } = yield* fakeEli(sending(maxPdfUploadSize, { ending: true }))
      const pdf = yield* eliClient.pdf(identifier, officialFile)

      expect(pdf).toHaveLength(maxPdfUploadSize)
    }),
  )

  it.effect.each([
    { situation: 'a path', location: () => `${actPath}/moved.html` },
    { situation: 'a full address', location: () => `${eliOrigin}${actPath}/moved.html` },
  ])('follows a redirect to $situation on the ELI origin', ({ location }) =>
    Effect.gen(function* () {
      const { eliClient, requested } = yield* fakeEli(
        inTurn(redirectTo(location), replyWith('<div />')),
      )

      expect(yield* eliClient.html(identifier)).toBe('<div />')
      expect(requested).toEqual([
        `${eliOrigin}${actPath}/text.html`,
        `${eliOrigin}${actPath}/moved.html`,
      ])
    }),
  )

  it.effect('does not follow a redirect to another origin', () =>
    Effect.gen(function* () {
      const { eliClient, arrivals } = yield* fakeEli(
        inTurn(
          redirectTo(host => `http://${host}/internal`),
          replyWith('secret'),
        ),
      )

      const failure = yield* Effect.flip(eliClient.html(identifier))

      expect(failure).toBeInstanceOf(InfrastructureError)
      expect(yield* Queue.size(arrivals)).toBe(1)
    }),
  )

  it.effect('gives up on a redirect that leads back to itself', () =>
    Effect.gen(function* () {
      const { eliClient, requested } = yield* fakeEli(redirectTo(() => `${actPath}/text.html`))
      const failure = yield* Effect.flip(eliClient.html(identifier))

      expect(failure).toBeInstanceOf(InfrastructureError)
      expect(requested).toHaveLength(4)
    }),
  )

  it.live('asks again for a PDF cut off on the way', () =>
    Effect.gen(function* () {
      const bytes = new TextEncoder().encode('%PDF-1.7')
      const { eliClient, requested } = yield* fakeEli(inTurn(hangUp, replyWith(bytes)))

      expect(new Uint8Array(yield* eliClient.pdf(identifier, officialFile))).toEqual(bytes)
      expect(requested).toHaveLength(2)
    }),
  )

  it.live.each([
    { situation: 'was busy', first: refuseWith(429) },
    { situation: 'failed', first: refuseWith(502) },
    { situation: 'hung up', first: hangUp },
  ])('asks again after the server $situation', ({ first }) =>
    Effect.gen(function* () {
      const { eliClient, requested } = yield* fakeEli(inTurn(first, replyWith('<div />')))

      expect(yield* eliClient.html(identifier)).toBe('<div />')
      expect(requested).toHaveLength(2)
    }),
  )

  it.live.each([
    { situation: 'keeps failing', reply: refuseWith(503) },
    { situation: 'keeps hanging up', reply: hangUp },
  ])('gives up after two tries when the server $situation', ({ reply }) =>
    Effect.gen(function* () {
      const { eliClient, requested } = yield* fakeEli(reply)
      const failure = yield* Effect.flip(eliClient.html(identifier))

      expect(failure).toBeInstanceOf(EliUnavailable)
      expect(failure).toMatchObject({ identifier })
      expect(requested).toHaveLength(2)
    }),
  )

  it.effect('does not ask again for an act the server does not have', () =>
    Effect.gen(function* () {
      const { eliClient, requested } = yield* fakeEli(refuseWith(404))
      const failure = yield* Effect.flip(eliClient.html(identifier))

      expect(failure).toBeInstanceOf(InfrastructureError)
      expect(requested).toHaveLength(1)
    }),
  )

  it.effect('waits 45 seconds for an answer and twice at most', () =>
    Effect.gen(function* () {
      const { eliClient, requested, arrivals } = yield* fakeEli(stayingSilent)
      const reading = yield* eliClient.html(identifier).pipe(Effect.flip, Effect.forkScoped)

      yield* Queue.take(arrivals)
      yield* TestClock.adjust('44 seconds')

      expect(requested).toHaveLength(1)

      yield* TestClock.adjust('2 seconds')
      yield* Queue.take(arrivals)
      yield* TestClock.adjust('45 seconds')

      expect(yield* Fiber.join(reading)).toBeInstanceOf(EliUnavailable)
      expect(requested).toHaveLength(2)
    }),
  )
})
