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
import { Cause, DateTime, Duration, Effect, Layer, Option, Schema } from 'effect'
import { HttpClient, HttpClientRequest, type HttpClientResponse } from 'effect/http'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { Eli, type EliPublication } from '../application/EliService.js'

const origin = 'https://api.sejm.gov.pl/eli/acts'
const requestTimeout = Duration.seconds(45)
const consolidatedReference = 'Tekst jednolity dla aktu'
const amendingActs = 'Akty zmieniające'
const amendedActs = 'Akty zmienione'
const officialPublication = 'O'
const officialConsolidation = 'T'
const statute = 'Ustawa'
const regulation = 'Rozporządzenie'
const pdfFilename = /^D\d+L?\.pdf$/
const date = EliStateDate

const Relation = Schema.Struct({
  id: EliIdentifier,
  date: Schema.optionalKey(Schema.NullOr(Schema.String)),
})

const Metadata = Schema.Struct({
  ELI: EliIdentifier,
  title: Schema.NonEmptyString,
  type: Schema.String,
  displayAddress: Schema.NonEmptyString,
  textHTML: Schema.Boolean,
  textPDF: Schema.Boolean,
  promulgation: date,
  legalStatusDate: Schema.optionalKey(Schema.NullOr(date)),
  entryIntoForce: Schema.optionalKey(Schema.NullOr(date)),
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
})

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
  date: Schema.is(EliStateDate)(date) ? DateTime.make(date) : Option.none(),
})

const translatePublication = (metadata: typeof Metadata.Type): EliPublication => {
  const consolidatedFor = metadata.references?.[consolidatedReference]?.[0]?.id
  const files = metadata.texts.filter(file => pdfFilename.test(file.fileName))

  const pdf =
    (consolidatedFor === undefined
      ? undefined
      : files.find(file => file.type === officialConsolidation)) ??
    files.find(file => file.type === officialPublication)

  return {
    metadata: {
      identifier: metadata.ELI,
      documentIdentifier: consolidatedFor ?? metadata.ELI,
      title: metadata.title,
      label: metadata.displayAddress,
      documentKind: documentKind(metadata.type),
      textKind: consolidatedFor === undefined ? originalText : officialConsolidatedText,
      effectiveFrom: DateTime.makeUnsafe(metadata.entryIntoForce ?? metadata.promulgation),
      stateDate: DateTime.makeUnsafe(metadata.legalStatusDate ?? metadata.promulgation),
      hasHtml: metadata.textHTML,
      amendments: (metadata.references?.[amendingActs] ?? []).map(relation),
      amendedActs: (metadata.references?.[amendedActs] ?? []).map(relation),
      promulgatedAt: DateTime.makeUnsafe(metadata.promulgation),
    },
    pdf:
      metadata.textPDF && pdf !== undefined
        ? Option.some({ name: pdf.fileName, category: pdf.type })
        : Option.none(),
  }
}

export const layer = Layer.effect(
  Eli,
  Effect.gen(function* () {
    const client = HttpClient.filterStatusOk(yield* HttpClient.HttpClient)

    const read = <A, E>(
      url: string,
      consume: (response: HttpClientResponse.HttpClientResponse) => Effect.Effect<A, E>,
    ) =>
      client.execute(HttpClientRequest.get(url)).pipe(
        Effect.flatMap(consume),
        Effect.timeout(requestTimeout),
        Effect.mapError(cause => new Cause.UnknownError(cause)),
        InfrastructureError.wrap('EliService'),
      )

    const publication = Effect.fn('Eli.publication')(function* (identifier: EliIdentifier) {
      const raw = yield* read(`${origin}/${identifier}`, response => response.json)

      const decoded = yield* Schema.decodeUnknownEffect(Metadata)(raw).pipe(
        InfrastructureError.wrap('Eli'),
      )

      return yield* Effect.try({
        try: () => {
          if (decoded.ELI !== identifier) {
            throw new Error('ELI returned metadata for a different act')
          }

          return translatePublication(decoded)
        },
        catch: cause => new Cause.UnknownError(cause),
      }).pipe(InfrastructureError.wrap('Eli'))
    })

    return Eli.of({
      publication,
      html: Effect.fn('Eli.html')(function* (identifier) {
        return yield* read(`${origin}/${identifier}/text.html`, response => response.text)
      }),
      pdf: Effect.fn('Eli.pdf')(function* (identifier, reference) {
        const buffer = yield* read(
          `${origin}/${identifier}/text/${reference.category}/${reference.name}`,
          response => response.arrayBuffer,
        )

        const body = new Uint8Array(buffer)

        if (body.length > maxPdfUploadSize) {
          return yield* Effect.fail(
            new Cause.UnknownError('Official ELI PDF exceeds the upload limit'),
          ).pipe(InfrastructureError.wrap('Eli'))
        }

        return body
      }),
    })
  }),
)
