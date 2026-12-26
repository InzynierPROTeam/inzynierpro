import {
  ContentAssetId,
  pdfMediaType,
  sourceImportUpload,
} from '@inzpro/domain/modules/learning-content/content-asset'
import {
  articleCountMismatch,
  type EliBuildId,
} from '@inzpro/domain/modules/learning-content/eli-build'
import { Context, Effect, Layer, Option } from 'effect'
import { FileUploads } from '~backend/runtime/storage/FileUploads.js'

import {
  baseFileTitle,
  baseFileUrl,
  isConsolidated,
} from '../../domain/eli-import/EliImportRules.js'
import { validateEliSections } from '../../domain/EliBuildRules.js'
import { DuplicateEliSection } from '../../domain/EliErrors.js'
import { EliBuildReader } from '../ports/EliBuildReader.js'
import { EliClient } from '../ports/EliClient.js'
import { SourceReader } from '../ports/SourceReader.js'
import { EliAmendmentsService } from './EliAmendmentsService.js'
import { EliBaseTextService } from './EliBaseTextService.js'

const make = Effect.gen(function* () {
  const eliBuildReader = yield* EliBuildReader
  const eliBaseTextService = yield* EliBaseTextService
  const eliAmendmentsService = yield* EliAmendmentsService
  const eliClient = yield* EliClient
  const sourceReader = yield* SourceReader
  const fileUploads = yield* FileUploads

  return {
    load: Effect.fn('Sources.EliImportLoading.load')(function* (id: EliBuildId) {
      const run = yield* eliBuildReader.find(id)

      if (Option.isNone(run) || Option.isSome(run.value.editionId)) {
        return Option.none()
      }

      const requested = run.value.amendments
      const act = yield* eliBaseTextService.load(run.value.identifier)
      const knownDocument = yield* sourceReader.byEliIdentifier(act.documentIdentifier)

      const original = yield* Effect.gen(function* () {
        if (!isConsolidated(act)) {
          return Option.some(act)
        }

        if (Option.isSome(knownDocument) && Option.isNone(requested)) {
          return Option.none()
        }

        const published = yield* eliClient.publication(act.documentIdentifier)

        return Option.some(published.metadata)
      })

      const amended =
        Option.isSome(requested) && Option.isSome(original)
          ? Option.some(yield* eliAmendmentsService.build(act, original.value, requested.value))
          : Option.none()

      const text = Option.match(amended, {
        onSome: result => ({ ...result, effectiveFrom: result.stateDate }),
        onNone: () => ({
          sections: act.sections,
          stateDate: act.stateDate,
          effectiveFrom: act.effectiveFrom,
          changes: [],
          warnings: [],
          files: [],
          provisions: [],
        }),
      })

      const provisions = [...text.provisions].sort()
      const editorial = provisions.length > 0 || text.warnings.length > 0

      const { duplicate, warnings } = validateEliSections(
        text.sections,
        editorial ? Option.none() : act.pdf.articleCount,
      )

      if (Option.isSome(duplicate)) {
        return yield* new DuplicateEliSection({ address: duplicate.value })
      }

      const baseCountWarnings = editorial
        ? validateEliSections(act.sections, act.pdf.articleCount).warnings.filter(
            warning => warning.kind === articleCountMismatch,
          )
        : []

      const amendingFiles = yield* Effect.forEach(text.files, file =>
        fileUploads.nextAssetId.pipe(Effect.map(assetId => ({ ...file, id: assetId }))),
      )

      const baseFile = {
        ...act.pdf,
        id: ContentAssetId.make(id),
        title: baseFileTitle(act, original),
        sourceUrl: baseFileUrl(act),
      }

      const files = yield* Effect.forEach([baseFile, ...amendingFiles], file =>
        fileUploads
          .write({
            assetId: file.id,
            purpose: sourceImportUpload,
            ownerId: Option.none(),
            mediaType: pdfMediaType,
            body: file.body,
          })
          .pipe(Effect.map(storageKey => ({ ...file, storageKey }))),
      )

      return Option.some({
        id,
        act,
        original,
        files,
        baseFile,
        provisions,
        editorial,
        amended: Option.isSome(amended),
        sections: text.sections,
        stateDate: text.stateDate,
        effectiveFrom: text.effectiveFrom,
        changes: text.changes,
        warnings: [...warnings, ...baseCountWarnings, ...text.warnings],
      })
    }),
  }
})

export class EliImportLoading extends Context.Service<
  EliImportLoading,
  Effect.Success<typeof make>
>()('backend/sources/EliImportLoading') {
  static readonly layer = Layer.effect(EliImportLoading, make)
}

export type LoadedBuild = Option.Option.Value<
  Effect.Success<ReturnType<(typeof EliImportLoading.Service)['load']>>
>
