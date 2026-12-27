import type { DateTimeUtc } from '@inzpro/domain/common/date-time'
import type { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import type { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import type { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import type { SpecializationId } from '@inzpro/domain/modules/qualification-paths/specialization'
import type { ChecklistItemId } from '@inzpro/domain/modules/qualification-process/checklist'
import { DateTime, Array as Arr, Effect, Schema } from 'effect'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import {
  type makeQualificationFixtureStatements,
  qualificationFixtureStatements as statements,
} from './QualificationFixtureStatements.js'

type Request<Name extends keyof ReturnType<typeof makeQualificationFixtureStatements>> = Parameters<
  ReturnType<typeof makeQualificationFixtureStatements>[Name]
>[0]

type OfficeContact = Pick<Request<'addPhones'>[number], 'value' | 'label'>

export type NewExamSession = Omit<
  Request<'addExamSession'>,
  'published' | 'sourceUrl' | 'checkedAt'
>

export type NewChamberOffice = Request<'addOffice'> & {
  readonly phones: ReadonlyArray<OfficeContact>
  readonly emails: ReadonlyArray<OfficeContact>
}

export type NewChamberWebsite = Request<'addWebsite'>

export type NewProcessStage = Request<'addStage'>

export type NewProcessStageDate = Request<'addStageDate'>

export type NewChecklistItem = Request<'addChecklistItem'>

export const addExamSession = Effect.fnUntraced(function* (session: NewExamSession) {
  const { addExamSession } = yield* statements

  const { id } = yield* addExamSession({
    ...session,
    published: true,
    sourceUrl: 'https://example.org',
    checkedAt: yield* DateTime.now,
  })

  return id
})

export const closeSelection = Effect.fnUntraced(function* (
  id: ExamSessionId,
  selectionClosesAt: DateTimeUtc,
) {
  const { closeSelection } = yield* statements

  yield* closeSelection({ id, selectionClosesAt })
})

export const addChamberOffice = Effect.fnUntraced(function* ({
  phones,
  emails,
  ...office
}: NewChamberOffice) {
  const { addOffice, addPhones, addEmails } = yield* statements
  const { id } = yield* addOffice(office)

  const rows = (contacts: ReadonlyArray<OfficeContact>) =>
    contacts.map((contact, index) => ({ officeId: id, sortOrder: index, ...contact }))

  const phoneRows = rows(phones)
  const emailRows = rows(emails)

  if (Arr.isReadonlyArrayNonEmpty(phoneRows)) {
    yield* addPhones(phoneRows)
  }

  if (Arr.isReadonlyArrayNonEmpty(emailRows)) {
    yield* addEmails(emailRows)
  }

  return id
})

export const addChamberWebsite = Effect.fnUntraced(function* (website: NewChamberWebsite) {
  const { addWebsite } = yield* statements
  const { id } = yield* addWebsite(website)

  return id
})

export const addProcessStage = Effect.fnUntraced(function* (stage: NewProcessStage) {
  const { addStage } = yield* statements
  const { id } = yield* addStage(stage)

  return id
})

export const addProcessStageDate = Effect.fnUntraced(function* (date: NewProcessStageDate) {
  const { addStageDate } = yield* statements
  const { id } = yield* addStageDate(date)

  return id
})

export const addChecklistItem = Effect.fnUntraced(function* (item: NewChecklistItem) {
  const { addChecklistItem } = yield* statements
  const { id } = yield* addChecklistItem(item)

  return id
})

export const setChecklistItemPublished = Effect.fnUntraced(function* (
  id: ChecklistItemId,
  published: boolean,
) {
  const { setChecklistItemPublished } = yield* statements

  yield* setChecklistItemPublished({ id, published })
})

export const touchSpecializationOf = Effect.fnUntraced(function* (id: QualificationPathId) {
  const { touchSpecializationOf } = yield* statements

  yield* touchSpecializationOf(id)
})

export const unpublishPath = Effect.fnUntraced(function* (id: QualificationPathId) {
  const { unpublishPath } = yield* statements

  yield* unpublishPath(id)
})

export const unpublishPathsOf = Effect.fnUntraced(function* (id: SpecializationId) {
  const { unpublishPathsOf } = yield* statements

  yield* unpublishPathsOf(id)
})

export const unpublishSession = Effect.fnUntraced(function* (id: ExamSessionId) {
  const { unpublishSession } = yield* statements

  yield* unpublishSession(id)
})

export const unpublishDistrictChamber = Effect.fnUntraced(function* (id: DistrictChamberId) {
  const { unpublishDistrictChamber } = yield* statements

  yield* unpublishDistrictChamber(id)
})

class Rollback extends Schema.TaggedError<Rollback, { readonly brand: unique symbol }>()(
  'Rollback',
  {},
) {}

const isRollback = Schema.is(Rollback)

export const rolledBack = <A, E, R>(effect: Effect.Effect<A, E, R>) =>
  Transaction.use(transaction =>
    transaction.run(effect.pipe(Effect.andThen(Effect.fail(new Rollback())))),
  ).pipe(Effect.catchIf(isRollback, () => Effect.void))

export const moveDistrictChamber = Effect.fnUntraced(function* (
  id: DistrictChamberId,
  to: GeneralChamberId,
) {
  const { moveDistrictChamber } = yield* statements

  yield* moveDistrictChamber({ id, to })
})

export const moveExamSession = Effect.fnUntraced(function* (
  id: ExamSessionId,
  to: GeneralChamberId,
) {
  const { moveExamSession } = yield* statements

  yield* moveExamSession({ id, to })
})

export const moveSpecialization = Effect.fnUntraced(function* (
  id: SpecializationId,
  to: GeneralChamberId,
) {
  const { moveSpecialization } = yield* statements

  yield* moveSpecialization({ id, to })
})

export const movePath = Effect.fnUntraced(function* (
  id: QualificationPathId,
  to: SpecializationId,
) {
  const { movePath } = yield* statements

  yield* movePath({ id, to })
})
