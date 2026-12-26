import { describe, expect, it } from '@effect/vitest'
import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import { ByteSize } from '@inzpro/domain/modules/learning-content/content-asset'
import { DateTime, Effect, Layer } from 'effect'
import { StaffPermissionMissing } from '~backend/modules/staff/public.js'
import { FileUploads } from '~backend/runtime/storage/FileUploads.js'
import { type Journal, makeJournal } from '~backend/testing/Journal.js'

import * as SourceUploadStubs from '../testing/SourceUploadStubs.js'
import * as RequestSourcePdfCommand from './RequestSourcePdfCommand.js'

const { manager, assetId } = SourceUploadStubs

const input = { actorId: manager, size: ByteSize.make(2048) }

const issued = {
  assetId,
  uploadUrl: 'https://storage.example.com/upload',
  expiresAt: DateTime.makeUnsafe('2026-01-01T00:15:00.000Z'),
}

const uploads = (journal: Journal) =>
  Layer.mock(FileUploads, {
    request: ({ purpose, ownerId, mediaType, size }) =>
      journal
        .note(`request ${purpose} ${mediaType} of ${size} bytes for ${ownerId}`)
        .pipe(Effect.as(issued)),
  })

const services = (journal: Journal, staff: Parameters<typeof SourceUploadStubs.staffServices>[1]) =>
  Layer.mergeAll(
    journal.transaction,
    uploads(journal),
    SourceUploadStubs.staffServices(journal, staff),
  )

const permitted = `require ${sourcesManagePermission} of ${manager}`
const locked = `lock ${sourcesManagePermission} of ${manager}`

describe('RequestSourcePdfCommand', () => {
  it.effect('issues an address for a PDF of the declared size and records who asked', () => {
    const journal = makeJournal()

    return Effect.gen(function* () {
      expect(yield* RequestSourcePdfCommand.execute(input)).toEqual(issued)
      expect(journal.entries).toEqual([
        permitted,
        'begin',
        locked,
        `request source_pdf application/pdf of 2048 bytes for ${manager}`,
        `activity request_source_pdf ${assetId}`,
        'commit',
      ])
    }).pipe(Effect.provide(services(journal, {})))
  })

  it.effect.each([
    {
      situation: 'someone who may not manage sources',
      staff: { refusedAtOnce: true },
      entries: [permitted],
    },
    {
      situation: 'someone whose access is revoked while the request waits',
      staff: { revokedMeanwhile: true },
      entries: [permitted, 'begin', locked, 'rollback'],
    },
  ])('issues nothing to $situation', ({ staff, entries }) => {
    const journal = makeJournal()

    return Effect.gen(function* () {
      expect(yield* Effect.flip(RequestSourcePdfCommand.execute(input))).toEqual(
        new StaffPermissionMissing({ permission: sourcesManagePermission }),
      )
      expect(journal.entries).toEqual(entries)
    }).pipe(Effect.provide(services(journal, staff)))
  })
})
