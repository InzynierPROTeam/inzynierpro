import type { Permission } from '@inzpro/domain/common/permission'
import { UserId } from '@inzpro/domain/modules/identity/user'
import {
  QuestionCount,
  ReferenceDocumentId,
} from '@inzpro/domain/modules/learning-content/reference-document'
import {
  ExamBlueprintId,
  ExamBlueprintVersion,
  ExamDurationMinutes,
  ExamSectionName,
  ExamSectionPosition,
} from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Layer } from 'effect'
import { StaffAccess, StaffChanges, StaffPermissionMissing } from '~backend/modules/staff/public.js'
import { makeJournal } from '~backend/testing/Journal.js'

import type { ManagedExamBlueprint } from '../domain/ManagedExamBlueprint.js'

export const actorId = UserId.make('0198a000-0000-7000-8000-00000000000a')
export const blueprintId = ExamBlueprintId.make('0198a000-0000-7000-8000-000000000001')
export const pathId = QualificationPathId.make('10000000-0000-7000-8000-000000000001')
export const lawId = ReferenceDocumentId.make('0198a000-0000-7000-8000-000000000002')

export const draft = {
  durationMinutes: ExamDurationMinutes.make(10),
  passThreshold: QuestionCount.make(1),
  sections: [
    {
      name: ExamSectionName.make('Law'),
      questionCount: QuestionCount.make(2),
      documentIds: [lawId],
    },
  ],
}

export const blueprint: ManagedExamBlueprint = {
  id: blueprintId,
  version: ExamBlueprintVersion.make(1),
  durationMinutes: draft.durationMinutes,
  passThreshold: draft.passThreshold,
  sections: [
    {
      position: ExamSectionPosition.make(1),
      name: ExamSectionName.make('Law'),
      questionCount: QuestionCount.make(2),
      documents: [{ id: lawId, title: 'Law' }],
    },
  ],
  pathIds: [pathId],
}

export const makeStaffJournal = ({ refused = false } = {}) => {
  const journal = makeJournal()

  const allow = (permission: Permission) =>
    refused ? Effect.fail(new StaffPermissionMissing({ permission })) : Effect.void

  const staff = Layer.mergeAll(
    journal.transaction,
    Layer.mock(StaffAccess, {
      require: (_, permission) =>
        journal.note(`require ${permission}`).pipe(Effect.andThen(allow(permission))),
    }),
    Layer.mock(StaffChanges, {
      perform: (_, permission, operation, changeOf) =>
        journal.note(`require ${permission}`).pipe(
          Effect.andThen(allow(permission)),
          Effect.andThen(operation),
          Effect.tap(result => {
            const change = changeOf(result)

            return journal.note(
              `activity ${change.operation} ${'resourceId' in change ? change.resourceId : 'none'}`,
            )
          }),
        ),
    }),
  )

  return { ...journal, staff }
}
