import {
  examSessionUpdate,
  officeUpdate,
  stageDateUpdate,
  websiteUpdate,
} from '@inzpro/domain/modules/exam-calendar/chamber-update'
import { Context, DateTime, Effect, Layer, Option } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { type ChamberUpdate, isSameChamberUpdate } from '../domain/ChamberUpdate.js'
import type { ExamSessionEntry } from '../domain/ManagedChambers.js'
import { ChamberUpdateOutdated } from '../domain/QualificationErrors.js'
import { ChamberRecords } from './ChamberRecords.js'
import { ExamSessionEditing } from './ExamSessionEditing.js'
import { ChamberContactRepository } from './ports/ChamberContactRepository.js'
import { ChamberDirectoryRepository } from './ports/ChamberDirectoryRepository.js'
import { ProcessEditingRepository } from './ports/ProcessEditingRepository.js'
import { ChamberRecordNotFound } from './QualificationApplicationErrors.js'
import { StageDateEditing } from './StageDateEditing.js'

export type AnnouncedSession = ExamSessionEntry & {
  readonly sessionId: Extract<ChamberUpdate, { kind: typeof examSessionUpdate }>['sessionId']
}

export class ChamberUpdates extends Context.Service<
  ChamberUpdates,
  {
    readonly apply: (
      update: ChamberUpdate,
      before: Option.Option<ChamberUpdate>,
    ) => Effect.Effect<
      { readonly announcement: Option.Option<AnnouncedSession> },
      ChamberRecordNotFound | ChamberUpdateOutdated | InfrastructureError
    >
  }
>()('backend/qualifications/ChamberUpdates') {
  static readonly layer = Layer.effect(
    ChamberUpdates,
    Effect.gen(function* () {
      const chamberRecords = yield* ChamberRecords
      const chamberContactRepository = yield* ChamberContactRepository
      const chamberDirectoryRepository = yield* ChamberDirectoryRepository
      const processEditingRepository = yield* ProcessEditingRepository
      const examSessionEditing = yield* ExamSessionEditing
      const stageDateEditing = yield* StageDateEditing

      const lock = Effect.fnUntraced(function* (update: ChamberUpdate) {
        switch (update.kind) {
          case officeUpdate:
          case websiteUpdate: {
            yield* chamberContactRepository.lockOwner(update.owner)

            return
          }

          case stageDateUpdate: {
            yield* processEditingRepository.lockStageChamber(update.stageId)

            return
          }

          case examSessionUpdate: {
            yield* chamberDirectoryRepository.lockSession(update.sessionId)
          }
        }
      })

      const found = Effect.fnUntraced(function* (saved: boolean) {
        if (!saved) {
          return yield* new ChamberRecordNotFound()
        }
      })

      const write = Effect.fnUntraced(function* (update: ChamberUpdate) {
        const checkedAt = yield* DateTime.now

        switch (update.kind) {
          case officeUpdate: {
            const { officeId, owner, entry } = update

            if (Option.isNone(officeId)) {
              yield* chamberContactRepository.createOffice(owner, entry, checkedAt)
            } else {
              yield* found(
                yield* chamberContactRepository.saveOffice(officeId.value, entry, checkedAt),
              )
            }

            return Option.none()
          }

          case websiteUpdate: {
            const { websiteId, owner, entry } = update

            if (Option.isNone(websiteId)) {
              yield* chamberContactRepository.createWebsite(owner, entry, checkedAt)
            } else {
              yield* found(
                yield* chamberContactRepository.saveWebsite(websiteId.value, entry, checkedAt),
              )
            }

            return Option.none()
          }

          case stageDateUpdate: {
            const { examSessionId, districtChamberId } = update.entry

            yield* stageDateEditing.save(
              { stageId: update.stageId, examSessionId, districtChamberId },
              update.entry,
            )

            return Option.none()
          }

          case examSessionUpdate: {
            const { sessionId, entry } = update
            const { announcesWrittenDate } = yield* examSessionEditing.edit(sessionId, entry)

            return announcesWrittenDate ? Option.some({ ...entry, sessionId }) : Option.none()
          }
        }
      })

      return ChamberUpdates.of({
        apply: Effect.fn('Qualifications.ChamberUpdates.apply')(function* (update, before) {
          yield* lock(update)

          const { current } = yield* chamberRecords.read(update)

          if (!Option.makeEquivalence(isSameChamberUpdate)(current, before)) {
            return yield* new ChamberUpdateOutdated()
          }

          return { announcement: yield* write(update) }
        }),
      })
    }),
  )
}
