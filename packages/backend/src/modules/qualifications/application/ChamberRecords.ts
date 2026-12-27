import type { Uuid } from '@inzpro/domain/common/id'
import {
  districtChamberOwner,
  generalChamberOwner,
} from '@inzpro/domain/modules/exam-calendar/chamber-contact'
import {
  examSessionUpdate,
  officeUpdate,
  stageDateUpdate,
  websiteUpdate,
} from '@inzpro/domain/modules/exam-calendar/chamber-update'
import type { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import { joinWithDivider } from '@inzpro/utils/string'
import { Array as Arr, Context, Effect, Layer, Option, pipe } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { ChamberUpdate } from '../domain/ChamberUpdate.js'
import type {
  ManagedDistrictChamber,
  ManagedExamSession,
  ManagedGeneralChamber,
} from '../domain/ManagedChambers.js'
import type { ChamberOwner, ManagedChamberContacts } from '../domain/ManagedContacts.js'
import type { ManagedProcess } from '../domain/ManagedProcess.js'
import { ManagedChamberReader } from './ports/ManagedChamberReader.js'
import { ManagedContactReader } from './ports/ManagedContactReader.js'
import { ManagedProcessReader } from './ports/ManagedProcessReader.js'
import { ChamberRecordNotFound } from './QualificationApplicationErrors.js'

export type ChamberRecord = {
  readonly chamber: {
    readonly kind: ChamberOwner['kind']
    readonly id: Uuid
    readonly shortName: string
  }
  readonly name: Option.Option<string>
  readonly current: Option.Option<ChamberUpdate>
}

export type ChamberList = {
  readonly generalChambers: ReadonlyArray<ManagedGeneralChamber>
  readonly districtChambers: ReadonlyArray<ManagedDistrictChamber>
}

export type ChamberDetails = {
  readonly contacts: ManagedChamberContacts
  readonly process: ManagedProcess
  readonly sessions: ReadonlyArray<ManagedExamSession>
}

type Update<Kind extends ChamberUpdate['kind']> = Extract<ChamberUpdate, { readonly kind: Kind }>

const nameDivider = ' · '

export class ChamberRecords extends Context.Service<
  ChamberRecords,
  {
    readonly read: (
      update: ChamberUpdate,
    ) => Effect.Effect<ChamberRecord, ChamberRecordNotFound | InfrastructureError>
    readonly chambers: Effect.Effect<ChamberList, InfrastructureError>
    readonly details: (owner: ChamberOwner) => Effect.Effect<ChamberDetails, InfrastructureError>
  }
>()('backend/qualifications/ChamberRecords') {
  static readonly layer = Layer.effect(
    ChamberRecords,
    Effect.gen(function* () {
      const managedChamberReader = yield* ManagedChamberReader
      const managedContactReader = yield* ManagedContactReader
      const managedProcessReader = yield* ManagedProcessReader

      const chambers = Effect.gen(function* () {
        const generalChambers = yield* managedChamberReader.generalChambers
        const districtChambers = yield* managedChamberReader.districtChambers

        return { generalChambers, districtChambers }
      })

      const chamberOf = Effect.fnUntraced(function* (owner: ChamberOwner) {
        const { generalChambers, districtChambers } = yield* chambers

        const listed: ReadonlyArray<{ readonly id: Uuid; readonly shortName: string }> =
          owner.kind === generalChamberOwner ? generalChambers : districtChambers

        const found = Arr.findFirst(listed, chamber => chamber.id === owner.id)

        if (Option.isNone(found)) {
          return yield* new ChamberRecordNotFound()
        }

        return { kind: owner.kind, id: owner.id, shortName: found.value.shortName }
      })

      const readOffice = Effect.fnUntraced(function* (update: Update<typeof officeUpdate>) {
        const chamber = yield* chamberOf(update.owner)

        if (Option.isNone(update.officeId)) {
          return { chamber, name: Option.some(update.entry.name), current: Option.none() }
        }

        const id = update.officeId.value
        const { offices } = yield* managedContactReader.contacts(update.owner)
        const office = offices.find(candidate => candidate.id === id)

        if (!office) {
          return yield* new ChamberRecordNotFound()
        }

        const { id: _, checkedAt: __, ...entry } = office

        return {
          chamber,
          name: Option.some(office.name),
          current: Option.some<ChamberUpdate>({ ...update, entry }),
        }
      })

      const readWebsite = Effect.fnUntraced(function* (update: Update<typeof websiteUpdate>) {
        const chamber = yield* chamberOf(update.owner)

        if (Option.isNone(update.websiteId)) {
          return { chamber, name: Option.some(update.entry.url), current: Option.none() }
        }

        const id = update.websiteId.value
        const { websites } = yield* managedContactReader.contacts(update.owner)
        const website = websites.find(candidate => candidate.id === id)

        if (!website) {
          return yield* new ChamberRecordNotFound()
        }

        const { id: _, checkedAt: __, ...entry } = website

        return {
          chamber,
          name: Option.some(website.url),
          current: Option.some<ChamberUpdate>({ ...update, entry }),
        }
      })

      const stageOf = Effect.fnUntraced(function* (update: Update<typeof stageDateUpdate>) {
        const { generalChambers } = yield* chambers

        for (const { id } of generalChambers) {
          const process = yield* managedProcessReader.process(id)
          const stage = process.stages.find(candidate => candidate.id === update.stageId)

          if (stage) {
            return { generalChamberId: id, stage, dates: process.dates }
          }
        }

        return yield* new ChamberRecordNotFound()
      })

      const sessionsOf = (generalChamberId: GeneralChamberId) =>
        managedChamberReader.sessions.pipe(
          Effect.map(Arr.filter(session => session.generalChamberId === generalChamberId)),
        )

      const readStageDate = Effect.fnUntraced(function* (update: Update<typeof stageDateUpdate>) {
        const { generalChamberId, stage, dates } = yield* stageOf(update)
        const { examSessionId, districtChamberId } = update.entry
        const sessions = yield* sessionsOf(generalChamberId)
        const session = sessions.find(candidate => candidate.id === examSessionId)
        const { districtChambers } = yield* chambers

        const district = Option.map(districtChamberId, id =>
          districtChambers.find(
            candidate => candidate.id === id && candidate.generalChamberId === generalChamberId,
          ),
        )

        if (!session || Option.exists(district, found => !found)) {
          return yield* new ChamberRecordNotFound()
        }

        const chamber = yield* chamberOf({ kind: generalChamberOwner, id: generalChamberId })

        const date = dates.find(
          candidate =>
            candidate.stageId === update.stageId &&
            candidate.examSessionId === examSessionId &&
            Option.getOrNull(candidate.districtChamberId) === Option.getOrNull(districtChamberId),
        )

        const districtName = pipe(
          district,
          Option.flatMapNullishOr(found => found?.shortName),
          Option.toArray,
        )

        return {
          chamber,
          name: Option.some(
            joinWithDivider([stage.name, session.name, ...districtName], nameDivider),
          ),
          current: Option.map(Option.fromUndefinedOr(date), found => ({
            ...update,
            entry: {
              examSessionId: found.examSessionId,
              districtChamberId: found.districtChamberId,
              startsAt: found.startsAt,
              endsAt: found.endsAt,
              isConfirmed: found.isConfirmed,
              sourceUrl: found.sourceUrl,
            },
          })),
        }
      })

      const readSession = Effect.fnUntraced(function* (update: Update<typeof examSessionUpdate>) {
        const sessions = yield* managedChamberReader.sessions
        const session = sessions.find(candidate => candidate.id === update.sessionId)

        if (!session) {
          return yield* new ChamberRecordNotFound()
        }

        const chamber = yield* chamberOf({
          kind: generalChamberOwner,
          id: session.generalChamberId,
        })

        const { id: _, generalChamberId: __, checkedAt: ___, ...entry } = session

        return {
          chamber,
          name: Option.some(session.name),
          current: Option.some<ChamberUpdate>({ ...update, entry }),
        }
      })

      const details = Effect.fnUntraced(function* (owner: ChamberOwner) {
        const contacts = yield* managedContactReader.contacts(owner)

        if (owner.kind === districtChamberOwner) {
          const process = { stages: [], dates: [], checklistItems: [] }

          return { contacts, process, sessions: [] }
        }

        return {
          contacts,
          process: yield* managedProcessReader.process(owner.id),
          sessions: yield* sessionsOf(owner.id),
        }
      })

      return ChamberRecords.of({
        chambers: chambers.pipe(Effect.withSpan('Qualifications.ChamberRecords.chambers')),
        details: Effect.fn('Qualifications.ChamberRecords.details')(details),
        read: Effect.fn('Qualifications.ChamberRecords.read')(function* (update) {
          switch (update.kind) {
            case officeUpdate: {
              return yield* readOffice(update)
            }

            case websiteUpdate: {
              return yield* readWebsite(update)
            }

            case stageDateUpdate: {
              return yield* readStageDate(update)
            }

            case examSessionUpdate: {
              return yield* readSession(update)
            }
          }
        }),
      })
    }),
  )
}
