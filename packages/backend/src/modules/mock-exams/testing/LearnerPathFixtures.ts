import { bothExamAccess, writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import { Effect, Layer, Schema } from 'effect'
import {
  AssignmentService,
  PathPermissionDenied,
  PreparationAccessService,
  UserQualificationPath,
} from '~backend/modules/preparation/public.js'
import type { Journal } from '~backend/testing/Journal.js'

import * as AttemptFixtures from './AttemptFixtures.js'

const goalVersion = 3

export const examSessionId = AttemptFixtures.uuid(90)

export const learnerPath = ({ archived = false }: { readonly archived?: boolean } = {}) =>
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
    accessScope: bothExamAccess,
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
      accessScope: bothExamAccess,
    },
  })

export const assignedPath = (path: ReturnType<typeof learnerPath> = learnerPath()) =>
  Layer.mock(PreparationAccessService)({
    require: (_userId, _pathId, access) =>
      access?.part === writtenExamAccess || access?.includeArchived === true
        ? Effect.succeed(path)
        : Effect.fail(new PathPermissionDenied()),
  })

export const unassignedPath = Layer.mock(PreparationAccessService)({
  require: () => Effect.fail(new PathPermissionDenied()),
})

export const lockableAccess = (journal: Journal) =>
  Layer.mergeAll(
    assignedPath(),
    Layer.mock(AssignmentService)({ lockForShare: () => journal.note('lock assignment') }),
  )
