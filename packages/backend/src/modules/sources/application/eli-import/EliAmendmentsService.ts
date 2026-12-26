import { Context, DateTime, Effect, Layer, Option } from 'effect'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import {
  amendingActCandidates,
  applyAmendments,
  listedArticles,
  type PlannedAmendment,
  planAmendingAct,
  amendmentOrder,
  startingText,
} from '../../domain/eli-import/EliAmendmentPlanRules.js'
import type { EliBaseText } from '../../domain/eli-import/EliDocumentModel.js'
import { promulgatedFileUrl } from '../../domain/eli-import/EliImportRules.js'
import type { EliMetadata } from '../../domain/eli-import/EliPublication.js'
import type { EliAmendmentChange } from '../../domain/EliBuildModel.js'
import type { EliAmendments } from '../../domain/EliBuildModel.js'
import type { EliBuildWarning } from '../../domain/EliBuildModel.js'
import type { EliUnavailable } from '../../domain/EliErrors.js'
import { OfficialEliPdfUnavailable } from '../../domain/EliErrors.js'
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
        build: Effect.fn('Sources.EliAmendmentsService.build')(function* (
          base: EliBaseText,
          document: EliMetadata,
          request: EliAmendments,
        ) {
          const stateDate = DateTime.makeUnsafe(request.stateDate)
          const start = startingText(base, stateDate)
          const listed = listedArticles(request)

          const publications = yield* Effect.forEach(
            amendingActCandidates(document, request, base.stateDate),
            identifier => eliClient.publication(identifier),
            { concurrency: publicationConcurrency },
          )

          const planned: Array<PlannedAmendment> = []
          const provisions: Array<string> = []
          const planWarnings: Array<typeof EliBuildWarning.Type> = []

          const sourceFiles: Array<AmendmentPdf & { date: DateTime.Utc; metadata: EliMetadata }> =
            []

          for (const { metadata, pdf } of publications) {
            if (DateTime.isGreaterThan(metadata.promulgatedAt, stateDate)) {
              continue
            }

            const identifier = metadata.identifier
            const requested = listed.get(identifier)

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

            const plan = planAmendingAct({
              metadata,
              articles,
              requested,
              document,
              baseStateDate: base.stateDate,
              stateDate,
            })

            if (Option.isNone(plan)) {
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

            planned.push(...plan.value.amendments)
            provisions.push(...plan.value.provisions)
            planWarnings.push(...plan.value.warnings)

            sourceFiles.push({
              metadata,
              date: plan.value.date,
              title: `Zmiana: ${metadata.label}`,
              sourceUrl: promulgatedFileUrl(identifier),
              pageCount,
              body,
            })
          }

          const applied = applyAmendments(start.sections, planned)

          const files = sourceFiles
            .toSorted(amendmentOrder)
            .map(({ title, sourceUrl, pageCount, body }) => ({
              title,
              sourceUrl,
              pageCount,
              body,
            }))

          return {
            sections: applied.sections,
            warnings: [...start.warnings, ...planWarnings, ...applied.warnings],
            changes: applied.changes,
            provisions,
            files,
            stateDate,
          }
        }),
      })
    }),
  )
}
