import { maxPdfUploadSize } from '@inzpro/domain/modules/learning-content/content-asset'
import {
  officialConsolidatedText,
  originalText,
} from '@inzpro/domain/modules/learning-content/document-edition'
import { EliStateDate } from '@inzpro/domain/modules/learning-content/eli-build'
import { EliIdentifier } from '@inzpro/domain/modules/learning-content/eli-identifier'
import {
  codeDocument,
  regulationDocument,
  statuteDocument,
} from '@inzpro/domain/modules/learning-content/reference-document'
import { Duration, Effect, Layer, Option, Predicate, Schedule, Schema, Stream } from 'effect'
import {
  HttpClient,
  HttpClientError,
  HttpClientRequest,
  type HttpClientResponse,
} from 'effect/http'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { EliClient } from '../../application/ports/EliClient.js'
import { EliUnavailable } from '../../domain/EliErrors.js'
import type { EliPublication } from '../../domain/EliPublication.js'

const service = 'EliClient'
const origin = 'https://api.sejm.gov.pl/eli/acts'
const requestTimeout = Duration.seconds(45)
const retries = 2
const firstRetryDelay = Duration.millis(500)
const consolidatedReference = 'Tekst jednolity dla aktu'
const amendingActs = 'Akty zmieniające'
const amendedActs = 'Akty zmienione'
const officialPublication = 'O'
const officialConsolidation = 'T'
const statute = 'Ustawa'
const regulation = 'Rozporządzenie'
const pdfFilename = /^D\d+L?\.pdf$/

const EliDate = EliStateDate.pipe(Schema.decodeTo(Schema.DateTimeUtcFromString))

const Relation = Schema.Struct({
  id: EliIdentifier,
  date: Schema.optionalKey(Schema.NullOr(Schema.String)),
})

const ActResponse = Schema.fromJsonString(
  Schema.Struct({
    ELI: EliIdentifier,
    title: Schema.NonEmptyString,
    type: Schema.String,
    displayAddress: Schema.NonEmptyString,
    textHTML: Schema.Boolean,
    textPDF: Schema.Boolean,
    promulgation: EliDate,
    legalStatusDate: Schema.optionalKey(Schema.NullOr(EliDate)),
    entryIntoForce: Schema.optionalKey(Schema.NullOr(EliDate)),
    texts: Schema.Array(Schema.Struct({ type: Schema.String, fileName: Schema.String })),
    references: Schema.optionalKey(
      Schema.Struct({
        [amendingActs]: Schema.optionalKey(Schema.Array(Relation)),
        [amendedActs]: Schema.optionalKey(Schema.Array(Relation)),
        [consolidatedReference]: Schema.optionalKey(
          Schema.Array(Schema.Struct({ id: EliIdentifier })),
        ),
      }),
    ),
  }),
)

type Act = typeof ActResponse.Type

const documentKind = (type: string) => {
  if (type === statute) {
    return statuteDocument
  }

  if (type === regulation) {
    return regulationDocument
  }

  return codeDocument
}

const relation = ({ id, date }: typeof Relation.Type) => ({
  id,
  date: Option.fromNullishOr(date).pipe(Option.flatMap(Schema.decodeOption(EliDate))),
})

const toPublication = (act: Act): EliPublication => {
  const consolidatedFor = act.references?.[consolidatedReference]?.[0]?.id
  const files = act.texts.filter(file => pdfFilename.test(file.fileName))

  const file =
    (consolidatedFor === undefined
      ? undefined
      : files.find(({ type }) => type === officialConsolidation)) ??
    files.find(({ type }) => type === officialPublication)

  return {
    metadata: {
      identifier: act.ELI,
      documentIdentifier: consolidatedFor ?? act.ELI,
      title: act.title,
      label: act.displayAddress,
      documentKind: documentKind(act.type),
      textKind: consolidatedFor === undefined ? originalText : officialConsolidatedText,
      effectiveFrom: act.entryIntoForce ?? act.promulgation,
      stateDate: act.legalStatusDate ?? act.promulgation,
      hasHtml: act.textHTML,
      amendments: (act.references?.[amendingActs] ?? []).map(relation),
      amendedActs: (act.references?.[amendedActs] ?? []).map(relation),
      promulgatedAt: act.promulgation,
    },
    pdf:
      act.textPDF && file !== undefined
        ? Option.some({ name: file.fileName, category: file.type })
        : Option.none(),
  }
}

const isInterruptedBody = <E>(error: E) =>
  HttpClientError.isHttpClientError(error) && Predicate.isTagged(error.reason, 'DecodeError')

const isTransient = <E>(error: E) => HttpClient.isTransientError(error) || isInterruptedBody(error)

const rejected = <E>(cause: E) => new InfrastructureError({ service, cause })

type BodyFailure = HttpClientError.HttpClientError | InfrastructureError

const exceededLimit = (): Stream.Stream<Uint8Array, BodyFailure> =>
  Stream.fail(rejected('Official ELI PDF exceeds the upload limit'))

const readPdf = (response: HttpClientResponse.HttpClientResponse) => {
  const body: Stream.Stream<Uint8Array, BodyFailure> = response.stream

  return body.pipe(Stream.limitBytes(maxPdfUploadSize, exceededLimit), Stream.mkUint8Array)
}

export const layer = Layer.effect(
  EliClient,
  Effect.gen(function* () {
    const httpClient = HttpClient.filterStatusOk(yield* HttpClient.HttpClient)

    const fetchAct = <A, E>(
      identifier: EliIdentifier,
      path: string,
      consume: (response: HttpClientResponse.HttpClientResponse) => Effect.Effect<A, E>,
    ) =>
      httpClient.execute(HttpClientRequest.get(`${origin}/${identifier}${path}`)).pipe(
        Effect.flatMap(consume),
        Effect.timeout(requestTimeout),
        Effect.retry({
          times: retries,
          schedule: Schedule.exponential(firstRetryDelay),
          while: isTransient,
        }),
        Effect.mapError(cause =>
          isTransient(cause) ? new EliUnavailable({ identifier, cause }) : rejected(cause),
        ),
      )

    return EliClient.of({
      publication: Effect.fn('HttpEliClient.publication')(function* (identifier) {
        const body = yield* fetchAct(identifier, '', response => response.text)

        const act = yield* Schema.decodeEffect(ActResponse)(body).pipe(
          InfrastructureError.wrap(service),
        )

        if (act.ELI !== identifier) {
          return yield* rejected('ELI returned metadata for a different act')
        }

        return toPublication(act)
      }),
      html: Effect.fn('HttpEliClient.html')(function* (identifier) {
        return yield* fetchAct(identifier, '/text.html', response => response.text)
      }),
      pdf: Effect.fn('HttpEliClient.pdf')(function* (identifier, reference) {
        return yield* fetchAct(identifier, `/text/${reference.category}/${reference.name}`, readPdf)
      }),
    })
  }),
)
