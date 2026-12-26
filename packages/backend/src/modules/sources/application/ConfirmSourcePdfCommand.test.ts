import { describe, expect, it } from '@effect/vitest'
import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import {
  ByteSize,
  contentImageUpload,
  pdfMediaType,
  sourcePdfUpload,
  unsupportedTypeRejection,
} from '@inzpro/domain/modules/learning-content/content-asset'
import { DocumentPageCount } from '@inzpro/domain/modules/learning-content/document-edition'
import { DateTime, type Duration, Effect, Layer, Option } from 'effect'
import { TestClock } from 'effect/testing'
import { StaffPermissionMissing } from '~backend/modules/staff/public.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'
import { FileUploads } from '~backend/runtime/storage/FileUploads.js'
import type { PdfAsset, PendingFile } from '~backend/runtime/storage/StoredFileModel.js'
import { StoredFiles } from '~backend/runtime/storage/StoredFiles.js'
import {
  ContentUploadNotFound,
  ContentUploadRejected,
} from '~backend/runtime/storage/UploadErrors.js'
import { type Journal, makeJournal } from '~backend/testing/Journal.js'

import * as SourceUploadStubs from '../testing/SourceUploadStubs.js'
import * as ConfirmSourcePdfCommand from './ConfirmSourcePdfCommand.js'

const { manager, assetId } = SourceUploadStubs

const input = { actorId: manager, assetId }

const body = new TextEncoder().encode('%PDF-1.7')

const asset: Omit<typeof PdfAsset.Type, 'storageKey'> = {
  id: assetId,
  mediaType: pdfMediaType,
  size: ByteSize.make(body.byteLength),
  pageCount: DocumentPageCount.make(2),
}

const written: typeof PdfAsset.Type = { ...asset, storageKey: 'content-assets/this-attempt' }

const confirmedEarlier: typeof PdfAsset.Type = {
  ...asset,
  storageKey: 'content-assets/earlier-attempt',
}

const pending: PendingFile = {
  storageKey: 'content-uploads/staged',
  purpose: sourcePdfUpload,
  ownerId: Option.some(manager),
  mediaType: pdfMediaType,
  createdAt: DateTime.makeUnsafe(0),
}

const unavailable = new InfrastructureError({ service: 'FileStorage', cause: 'unavailable' })

type Upload = {
  readonly recorded?: ReadonlyArray<Option.Option<typeof PdfAsset.Type>>
  readonly staged?: Option.Option<PendingFile>
  readonly refusedFile?: boolean
  readonly failingWrite?: boolean
  readonly staff?: Parameters<typeof SourceUploadStubs.staffServices>[1]
}

const services = (
  journal: Journal,
  {
    recorded = [],
    staged = Option.some(pending),
    refusedFile = false,
    failingWrite = false,
    staff,
  }: Upload = {},
) => {
  const readings = [...recorded]

  return Layer.mergeAll(
    journal.transaction,
    SourceUploadStubs.staffServices(journal, staff),
    Layer.mock(StoredFiles, {
      pdf: () =>
        journal
          .note('look up')
          .pipe(Effect.andThen(Effect.sync(() => readings.shift() ?? Option.none()))),
    }),
    Layer.mock(FileUploads, {
      find: () => Effect.succeed(staged),
      readPdf: () =>
        journal
          .note('read the upload')
          .pipe(
            Effect.andThen(
              refusedFile
                ? Effect.fail(new ContentUploadRejected({ reason: unsupportedTypeRejection }))
                : Effect.succeed({ body, asset }),
            ),
          ),
      write: ({ purpose }) =>
        journal
          .note(`write ${purpose}`)
          .pipe(
            Effect.andThen(
              failingWrite ? Effect.fail(unavailable) : Effect.succeed(written.storageKey),
            ),
          ),
      record: ({ storageKey }) => journal.note(`record ${storageKey}`),
    }),
  )
}

const permitted = `require ${sourcesManagePermission} of ${manager}`
const locked = `lock ${sourcesManagePermission} of ${manager}`
const confirmed = `activity confirm_source_pdf ${assetId}`
const writing = [permitted, 'look up', 'read the upload', 'write source_pdf']

describe('ConfirmSourcePdfCommand', () => {
  it.effect('writes the file before the transaction that records it', () => {
    const journal = makeJournal()

    return Effect.gen(function* () {
      expect(yield* ConfirmSourcePdfCommand.execute(input)).toEqual(written)
      expect(journal.entries).toEqual([
        ...writing,
        'begin',
        locked,
        'look up',
        `record ${written.storageKey}`,
        confirmed,
        'commit',
      ])
    }).pipe(Effect.provide(services(journal)))
  })

  it.effect('returns a confirmed PDF again, long after the upload', () => {
    const journal = makeJournal()

    return Effect.gen(function* () {
      yield* TestClock.adjust('30 days')

      expect(yield* ConfirmSourcePdfCommand.execute(input)).toEqual(confirmedEarlier)
      expect(journal.entries).toEqual([permitted, 'look up', 'begin', locked, confirmed, 'commit'])
    }).pipe(Effect.provide(services(journal, { recorded: [Option.some(confirmedEarlier)] })))
  })

  it.effect('keeps the PDF another confirmation recorded in the meantime', () => {
    const journal = makeJournal()

    return Effect.gen(function* () {
      expect(yield* ConfirmSourcePdfCommand.execute(input)).toEqual(confirmedEarlier)
      expect(journal.entries).toEqual([...writing, 'begin', locked, 'look up', confirmed, 'commit'])
    }).pipe(
      Effect.provide(
        services(journal, { recorded: [Option.none(), Option.some(confirmedEarlier)] }),
      ),
    )
  })

  it.effect.each<{ situation: string; staged: Option.Option<PendingFile>; after: Duration.Input }>([
    { situation: 'was never requested', staged: Option.none(), after: '0 millis' },
    {
      situation: 'was requested for an image',
      staged: Option.some({ ...pending, purpose: contentImageUpload }),
      after: '0 millis',
    },
    { situation: 'is an hour old', staged: Option.some(pending), after: '1 hour' },
  ])('refuses an upload that $situation', ({ staged, after }) => {
    const journal = makeJournal()

    return Effect.gen(function* () {
      yield* TestClock.adjust(after)

      expect(yield* Effect.flip(ConfirmSourcePdfCommand.execute(input))).toEqual(
        new ContentUploadNotFound(),
      )
      expect(journal.entries).toEqual([permitted, 'look up'])
    }).pipe(Effect.provide(services(journal, { staged })))
  })

  it.effect.each([
    {
      situation: 'the file is not a PDF',
      upload: { refusedFile: true },
      failure: new ContentUploadRejected({ reason: unsupportedTypeRejection }),
      entries: [permitted, 'look up', 'read the upload'],
    },
    {
      situation: 'storage cannot take the file',
      upload: { failingWrite: true },
      failure: unavailable,
      entries: writing,
    },
    {
      situation: 'the actor may not manage sources',
      upload: { staff: { refusedAtOnce: true } },
      failure: new StaffPermissionMissing({ permission: sourcesManagePermission }),
      entries: [permitted],
    },
    {
      situation: 'access is revoked while the file is written',
      upload: { staff: { revokedMeanwhile: true } },
      failure: new StaffPermissionMissing({ permission: sourcesManagePermission }),
      entries: [...writing, 'begin', locked, 'rollback'],
    },
  ])('records nothing when $situation', ({ upload, failure, entries }) => {
    const journal = makeJournal()

    return Effect.gen(function* () {
      expect(yield* Effect.flip(ConfirmSourcePdfCommand.execute(input))).toEqual(failure)
      expect(journal.entries).toEqual(entries)
    }).pipe(Effect.provide(services(journal, upload)))
  })
})
