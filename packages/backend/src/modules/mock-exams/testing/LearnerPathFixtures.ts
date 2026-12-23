import {
  bothExamAccess,
  type ExamAccessScope,
} from '@inzpro/domain/modules/preparation/exam-access'
import { Effect, Layer, Schema } from 'effect'
import {
  AssignmentService,
  PreparationReader,
  UserQualificationPath,
} from '~backend/modules/preparation/public.js'
import type { Journal } from '~backend/testing/Journal.js'

import * as AttemptFixtures from './AttemptFixtures.js'

const goalVersion = 3

export const examSessionId = AttemptFixtures.uuid(90)

export const learnerPath = ({
  accessScope = bothExamAccess,
  archived = false,
}: { readonly accessScope?: ExamAccessScope; readonly archived?: boolean } = {}) =>
  Schema.decodeSync(UserQualificationPath)({
    id: AttemptFixtures.attemptFields.pathId,
    name: 'Path',
    specialization: {
      id: AttemptFixtures.uuid(91),
      code: 'konstrukcyjno-budowlana',
      name: 'Specialization',
      description: null,
    },
    qualificationKind: { id: AttemptFixtures.uuid(92), code: 'kierowanie', name: 'Kind' },
    qualificationScope: { id: AttemptFixtures.uuid(93), code: 'bez-ograniczen', name: 'Scope' },
    accessScope,
    version: 1,
    archived,
    generalChamberId: AttemptFixtures.uuid(94),
    districtChamber: null,
    goal: {
      version: goalVersion,
      examSessionId,
      sessionName: 'Session',
      sessionIsConfirmed: true,
      writtenAt: '2027-05-21T08:00:00.000Z',
      oralPlanningAt: '2027-06-04T08:00:00.000Z',
      oralExamDate: null,
      accessScope,
    },
  })

export const assignedPath = (path: ReturnType<typeof learnerPath> = learnerPath()) =>
  Layer.mock(PreparationReader)({ path: () => Effect.succeedSome(path) })

export const unassignedPath = Layer.mock(PreparationReader)({ path: () => Effect.succeedNone })

export const lockableAccess = (journal: Journal) =>
  Layer.mergeAll(
    assignedPath(),
    Layer.mock(AssignmentService)({ lockForShare: () => journal.note('lock assignment') }),
  )
