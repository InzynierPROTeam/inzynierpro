import {
  amendmentUnresolved,
  type EliAmendmentWarningReason,
  listedEliAmendments,
} from '@inzpro/domain/modules/learning-content/eli-build'
import type { EliIdentifier } from '@inzpro/domain/modules/learning-content/eli-identifier'
import { Context, DateTime, Effect, Layer, Option } from 'effect'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { applyEliInstruction, type EliParsedInstruction } from '../../domain/EliAmendmentRules.js'
import type { EliAmendmentChange } from '../../domain/EliBuildModel.js'
import type { EliAmendments } from '../../domain/EliBuildModel.js'
import type { EliBuildWarning } from '../../domain/EliBuildModel.js'
import type { EliBaseText } from '../../domain/EliDocumentModel.js'
import type { EliUnavailable } from '../../domain/EliErrors.js'
import { OfficialEliPdfUnavailable } from '../../domain/EliErrors.js'
import type { EliMetadata } from '../../domain/EliPublication.js'
import type { DocumentSection } from '../../domain/ReferenceDocumentModel.js'
import { EliClient } from '../ports/EliClient.js'
import { EliDocumentClient } from '../ports/EliDocumentClient.js'

type AmendmentPdf = {
  readonly title: string
  readonly sourceUrl: string
  readonly pageCount: EliBaseText['pdf']['pageCount']
  readonly body: Uint8Array
}

type AmendedEliText = {
  readonly sections: ReadonlyArray<DocumentSection>
  readonly warnings: ReadonlyArray<typeof EliBuildWarning.Type>
  readonly changes: ReadonlyArray<EliAmendmentChange>
  readonly provisions: ReadonlyArray<string>
  readonly files: ReadonlyArray<AmendmentPdf>
  readonly stateDate: DateTime.Utc
}

const publicationConcurrency = 4

const warning = (instruction: string): typeof EliBuildWarning.Type => ({
  handled: false,
  resolutionAddress: Option.none(),
  kind: amendmentUnresolved,
  address: Option.none(),
  instruction,
})

const unavailable = (reason: EliAmendmentWarningReason, citation: string) => ({
  ...warning(citation),
  reason,
})

const publicationOrder = (left: EliMetadata, right: EliMetadata) =>
  DateTime.Order(left.promulgatedAt, right.promulgatedAt) ||
  left.identifier.localeCompare(right.identifier, 'en', { numeric: true })

export class EliAmendmentsService extends Context.Service<
  EliAmendmentsService,
  {
    readonly build: (
      base: EliBaseText,
      document: EliMetadata,
      request: EliAmendments,
    ) => Effect.Effect<
      AmendedEliText,
      InfrastructureError | EliUnavailable | OfficialEliPdfUnavailable
    >
  }
>()('backend/sources/EliAmendmentsService') {
  static readonly layer = Layer.effect(
    EliAmendmentsService,
    Effect.gen(function* () {
      const eliClient = yield* EliClient
      const eliDocumentClient = yield* EliDocumentClient

      return EliAmendmentsService.of({
        build: Effect.fn('EliAmendmentsService.build')(function* (
          base: EliBaseText,
          document: EliMetadata,
          request: EliAmendments,
        ) {
          const stateDate = DateTime.makeUnsafe(request.stateDate)
          const warnings: Array<typeof EliBuildWarning.Type> = []
          const changes: Array<EliAmendmentChange> = []
          const provisions: Array<string> = []

          const files: Array<AmendmentPdf> = []

          let sections = base.sections

          if (!base.hasHtml) {
            warnings.push(unavailable('baseHtmlUnavailable', base.identifier))
          }

          if (DateTime.isLessThan(stateDate, base.stateDate)) {
            warnings.push(unavailable('stateDateBeforeBase', base.identifier))
            sections = []
          }

          const listed = new Map<EliIdentifier, Array<string>>()

          if (request.mode === listedEliAmendments) {
            for (const { identifier, article } of request.provisions) {
              const current = listed.get(identifier) ?? []
              current.push(article)
              listed.set(identifier, current)
            }
          }

          const discovered = Map.groupBy(document.amendments, relation => relation.id)

          const candidates =
            request.mode === listedEliAmendments ? [...listed.keys()] : [...discovered.keys()]

          const withinWindow = (effective: DateTime.Utc) =>
            DateTime.isGreaterThan(effective, base.stateDate) &&
            !DateTime.isGreaterThan(effective, stateDate)

          const publications = yield* Effect.forEach(
            candidates.filter(
              identifier =>
                request.mode === listedEliAmendments ||
                (discovered.get(identifier) ?? []).some(
                  ({ date }) =>
                    Option.isNone(date) || DateTime.isGreaterThan(date.value, base.stateDate),
                ),
            ),
            identifier => eliClient.publication(identifier),
            { concurrency: publicationConcurrency },
          )

          const planned: Array<{
            metadata: EliMetadata
            article: string
            point: EliParsedInstruction
            date: DateTime.Utc
          }> = []

          const sourceFiles: Array<AmendmentPdf & { date: DateTime.Utc; metadata: EliMetadata }> =
            []

          for (const { metadata, pdf } of publications) {
            if (DateTime.isGreaterThan(metadata.promulgatedAt, stateDate)) {
              continue
            }

            const identifier = metadata.identifier
            const requested = listed.get(identifier)

            const directDates = metadata.amendedActs.filter(
              relation => relation.id === document.identifier,
            )

            const reverseDates = discovered.get(identifier) ?? []

            const dates = new Map(
              [...directDates, ...reverseDates].flatMap(({ date }) =>
                Option.isSome(date)
                  ? [[DateTime.toEpochMillis(date.value), date.value] as const]
                  : [],
              ),
            )

            const ordinaryDate = dates.size === 1 ? dates.values().next().value : undefined

            const articles = metadata.hasHtml
              ? yield* eliClient
                  .html(identifier)
                  .pipe(
                    Effect.flatMap(html =>
                      eliDocumentClient.amendments(
                        html,
                        [document.identifier, base.identifier],
                        document.title,
                        requested,
                      ),
                    ),
                  )
              : []

            const due = (date: DateTime.Utc | undefined) => date === undefined || withinWindow(date)
            const usedDates: Array<DateTime.Utc> = []
            let included = false

            if (requested === undefined && articles.length === 0 && due(ordinaryDate)) {
              provisions.push(identifier)
              warnings.push(unavailable('articleUnidentified', identifier))
              included = true
            }

            for (const article of requested ?? articles.map(entry => entry.article)) {
              const provision = `${identifier} art.${article}`
              const parsed = articles.find(entry => entry.article === article)

              if (parsed === undefined || !parsed.targetConfirmed) {
                if (due(ordinaryDate)) {
                  provisions.push(provision)
                  warnings.push(
                    unavailable(
                      requested === undefined ? 'articleUnidentified' : 'articleUnavailable',
                      provision,
                    ),
                  )
                  included = true
                }

                continue
              }

              let articleIncluded = false

              for (const point of parsed.points) {
                const exceptions = parsed.commencements.filter(
                  ({ point: prefix }) =>
                    prefix === '' || point.point === prefix || point.point.startsWith(`${prefix}/`),
                )

                const [exception] = exceptions
                let date = ordinaryDate

                if (exception !== undefined) {
                  date = exceptions.length === 1 ? Option.getOrUndefined(exception.date) : undefined
                }

                if (!due(date)) {
                  continue
                }

                articleIncluded = true

                if (date === undefined) {
                  warnings.push({
                    ...unavailable('uncertainEffectiveDate', `${provision} ${point.point}`.trim()),
                    address: point.address,
                  })
                  continue
                }

                usedDates.push(date)
                planned.push({ metadata, article, point, date })
              }

              if (articleIncluded) {
                provisions.push(provision)
                included = true
              }
            }

            if (!included) {
              continue
            }

            if (Option.isNone(pdf)) {
              return yield* new OfficialEliPdfUnavailable()
            }

            const body = yield* eliClient.pdf(identifier, pdf.value)

            const { pageCount } = yield* eliDocumentClient.inspectPdf(body, {
              ...metadata,
              hasHtml: false,
            })

            sourceFiles.push({
              metadata,
              date: usedDates.sort(DateTime.Order)[0] ?? ordinaryDate ?? metadata.effectiveFrom,
              title: `Zmiana: ${metadata.label}`,
              sourceUrl: `https://eli.gov.pl/eli/${identifier}/ogl`,
              pageCount,
              body,
            })
          }

          planned.sort(
            (left, right) =>
              DateTime.Order(left.date, right.date) ||
              publicationOrder(left.metadata, right.metadata),
          )

          for (const { metadata, article, point } of planned) {
            const amended =
              point.instruction === undefined
                ? undefined
                : applyEliInstruction(sections, point.instruction)

            if (amended === undefined) {
              warnings.push({
                ...warning(`${metadata.identifier} art.${article} ${point.point}: ${point.text}`),
                address: point.address,
              })
              continue
            }

            const before = new Map(sections.map(unit => [unit.address, unit]))
            const after = new Map(amended.map(unit => [unit.address, unit]))
            const addresses = new Set([...before.keys(), ...after.keys()])

            for (const address of addresses) {
              if (before.get(address) !== after.get(address)) {
                changes.push({
                  identifier: metadata.identifier,
                  article,
                  point: point.point,
                  instruction: Option.some(point.text),
                  address,
                })
              }
            }

            sections = amended
          }

          sourceFiles.sort(
            (left, right) =>
              DateTime.Order(left.date, right.date) ||
              publicationOrder(left.metadata, right.metadata),
          )

          files.push(
            ...sourceFiles.map(({ title, sourceUrl, pageCount, body }) => ({
              title,
              sourceUrl,
              pageCount,
              body,
            })),
          )

          return { sections, warnings, changes, provisions, files, stateDate }
        }),
      })
    }),
  )
}
