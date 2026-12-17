import { runApi } from '@inzpro/api-client/lib/run-api'
import {
  getReferenceDocument,
  getDocumentPdfDownload,
} from '@inzpro/api-client/modules/learning-content'
import type { DocumentPackageCandidate } from '@inzpro/api-contracts/modules/learning-content/responses'
import type { ContentAssetId } from '@inzpro/domain/modules/learning-content/content-asset'
import type { ReferenceDocumentCode } from '@inzpro/domain/modules/learning-content/reference-document'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { formatDate } from '@inzpro/utils/date'
import { Effect } from 'effect'
import { textKindLabel } from '~platform/features/sources/utils'
import { apiHttpClient } from '~platform/lib/api-client'
import { saveFile } from '~platform/lib/file-download'

import { assemblePackage, countPackagePages } from './lib/assemble-package'
import type { PackageDetails } from './lib/merge-pdfs'
import { PackageError } from './lib/package-error'

type DownloadablePackageFile = {
  title: string
  url: string
  sourceUrl?: string
  assetId?: ContentAssetId
}

const officialFileTitlePage = (file: { title: string; sourceUrl: string }) => ({
  title: file.title,
  editionLabel: 'Urzędowy PDF',
  sourceUrl: file.sourceUrl,
})

const loadPackageDocument = (
  qualificationPathId: QualificationPathId,
  code: ReferenceDocumentCode,
) =>
  Effect.gen(function* () {
    const { document } = yield* getReferenceDocument({
      params: { qualificationPathId, code },
      query: {},
    })

    return {
      files: document.files ?? [],
      title: document.title,
      editionLabel: document.edition.label,
      textKindLabel: textKindLabel(document.edition.textKind),
      effectiveDate: formatDate(document.edition.effectiveFrom),
      sourceUrl: document.edition.externalUrl,
    }
  })

export const countDocumentPackagePages = ({
  qualificationPathId,
  documents,
  ...details
}: PackageDetails & {
  readonly qualificationPathId: QualificationPathId
  readonly documents: ReadonlyArray<DocumentPackageCandidate>
}) =>
  Effect.gen(function* () {
    if (documents.length === 0) {
      return 0
    }

    const entries = yield* Effect.forEach(
      documents,
      candidate =>
        loadPackageDocument(qualificationPathId, candidate.code).pipe(
          Effect.map(({ files, ...document }) =>
            files.length > 0
              ? files.map(file => ({ ...officialFileTitlePage(file), pageCount: file.pageCount }))
              : [{ ...document, pageCount: candidate.pdf?.pageCount ?? 0 }],
          ),
        ),
      { concurrency: 'unbounded' },
    )

    return yield* countPackagePages({ type: 'count', documents: entries.flat(), ...details })
  })

export const downloadDocumentPackage = ({
  qualificationPathId,
  codes,
  fileName,
  signal,
  ...details
}: PackageDetails & {
  readonly qualificationPathId: QualificationPathId
  readonly codes: ReadonlyArray<ReferenceDocumentCode>
  readonly fileName: string
  readonly signal: AbortSignal
}) =>
  runApi(
    Effect.gen(function* () {
      const filesPerDocument = yield* Effect.forEach(
        codes,
        (code, documentIndex) =>
          Effect.gen(function* () {
            const [{ files: _summaries, ...document }, download] = yield* Effect.all(
              [
                loadPackageDocument(qualificationPathId, code),
                getDocumentPdfDownload({ params: { qualificationPathId, code }, query: {} }),
              ],
              { concurrency: 'unbounded' },
            )

            const files: ReadonlyArray<DownloadablePackageFile> = download.files ?? [
              { title: document.title, url: download.url },
            ]

            return files.map(({ assetId, sourceUrl, ...file }) => ({
              document:
                sourceUrl === undefined
                  ? { ...document, url: file.url }
                  : { ...officialFileTitlePage({ title: file.title, sourceUrl }), url: file.url },
              assetId,
              code,
              documentIndex,
            }))
          }).pipe(Effect.mapError(cause => new PackageError({ cause, documentIndex }))),
        { concurrency: 'unbounded' },
      )

      const files = filesPerDocument.flat()

      const file = yield* assemblePackage(
        { type: 'assemble', documents: files.map(entry => entry.document), ...details },
        {
          refreshUrl: packageFileIndex => {
            const { code, assetId } = files[packageFileIndex]!

            return getDocumentPdfDownload({
              params: { qualificationPathId, code },
              query: {},
            }).pipe(
              Effect.flatMap(download => {
                if (download.files === undefined && assetId === undefined) {
                  return Effect.succeed(download.url)
                }

                const refreshed = download.files?.find(file => file.assetId === assetId)

                return refreshed === undefined
                  ? Effect.fail(new PackageError({ cause: new Error('The edition files changed') }))
                  : Effect.succeed(refreshed.url)
              }),
              Effect.mapError(
                cause => new PackageError({ cause, documentIndex: packageFileIndex }),
              ),
            )
          },
        },
      ).pipe(
        Effect.mapError(
          error =>
            new PackageError({
              cause: error,
              documentIndex:
                error.documentIndex === undefined
                  ? undefined
                  : files[error.documentIndex]?.documentIndex,
            }),
        ),
      )

      yield* saveFile(new Blob([file], { type: 'application/pdf' }), fileName)
    }),
    apiHttpClient,
    signal,
  )
