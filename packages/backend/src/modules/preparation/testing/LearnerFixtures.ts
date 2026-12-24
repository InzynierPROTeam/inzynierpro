import { UserId } from '@inzpro/domain/modules/identity/user'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import {
  ChecklistItemId,
  UserQualificationChecklistId,
} from '@inzpro/domain/modules/qualification-process/checklist'
import { Effect, Layer, Schema } from 'effect'
import { UserLocks } from '~backend/modules/identity/public.js'
import { ChecklistItem } from '~backend/modules/qualifications/public.js'
import type { Journal } from '~backend/testing/Journal.js'

import { PreparationAccess } from '../application/PreparationAccess.js'
import { UserQualificationPath } from '../domain/LearnerPath.js'
import { PathPermissionDenied } from '../domain/PreparationErrors.js'
import { ChecklistHeader } from '../domain/QualificationChecklist.js'

export const uuid = (suffix: number) =>
  `0190a000-0000-7000-8000-${String(suffix).padStart(12, '0')}`

export const userId = UserId.make(uuid(1))
export const pathId = QualificationPathId.make(uuid(2))

export const learnerPath = Schema.decodeSync(UserQualificationPath)({
  id: pathId,
  name: 'Path',
  specialization: {
    id: uuid(3),
    code: 'konstrukcyjno-budowlana',
    name: 'Specialization',
    description: null,
  },
  qualificationKind: { id: uuid(4), code: 'kierowanie', name: 'Kind' },
  qualificationScope: { id: uuid(5), code: 'bez-ograniczen', name: 'Scope' },
  accessScope: 'written',
  version: 2,
  archived: false,
  generalChamberId: uuid(6),
  districtChamber: null,
  goal: {
    version: 3,
    examSessionId: uuid(7),
    sessionName: 'Session',
    sessionIsConfirmed: true,
    writtenAt: '2027-05-21T08:00:00.000Z',
    oralPlanningAt: '2027-06-04T08:00:00.000Z',
    oralExamDate: null,
    accessScopeAtChange: 'written',
  },
})

export const itemId = (number: number) => ChecklistItemId.make(uuid(100 + number))

export const checklistItem = (number: number, carriesOver = false) =>
  Schema.decodeSync(ChecklistItem)({
    id: itemId(number),
    text: `Item ${number}`,
    stageId: null,
    carriesOver,
  })

export const checklistId = (number: number) => UserQualificationChecklistId.make(uuid(200 + number))

export const checklistHeader = (sequence: number, examSessionId = learnerPath.goal.examSessionId) =>
  Schema.decodeSync(ChecklistHeader)({
    id: checklistId(sequence),
    sequence,
    examSessionId,
    createdAt: '2027-01-01T08:00:00.000Z',
  })

export const lockingLearner = (journal: Journal) =>
  Layer.mergeAll(
    journal.transaction,
    Layer.mock(UserLocks)({ lockUser: () => journal.note('lock user') }),
  )

export const openPath = (journal: Journal, path: UserQualificationPath = learnerPath) =>
  Layer.mock(PreparationAccess)({
    require: () => journal.note('read path').pipe(Effect.as(path)),
  })

export const deniedPath = Layer.mock(PreparationAccess)({
  require: () => Effect.fail(new PathPermissionDenied()),
})
