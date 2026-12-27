import { expect } from '@effect/vitest'
import {
  ExamBlueprintRefused,
  ManagedExamBlueprintNotFound,
} from '@inzpro/api-contracts/modules/exam-blueprints/errors'
import { StaffPermissionRequired } from '@inzpro/api-contracts/modules/staff/errors'
import { PageLimit } from '@inzpro/domain/common/pagination'
import {
  contentEditPermission,
  sourcesManagePermission,
  type UserAccess,
} from '@inzpro/domain/common/permission'
import { staffRole } from '@inzpro/domain/common/role'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  ExamBlueprintId,
  ExamDurationMinutes,
  ExamSectionName,
  examDocumentOutsidePath,
  examThresholdOutOfRange,
} from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import { Effect } from 'effect'
import {
  addExamDocument,
  addExamQuestion,
  examConfiguration,
  examlessConfiguration,
  examRuntime,
  pathOf,
} from '~backend/testing/ExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'
import { staffVisitor } from '~backend/testing/StaffVisitors.js'

const managing: UserAccess = { role: staffRole, permissions: [sourcesManagePermission] }

const editing: UserAccess = { role: staffRole, permissions: [contentEditPermission] }

const unknownBlueprintId = ExamBlueprintId.make('0198a000-0000-7000-8000-0000000000ff')

integration('the exam blueprints', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('are managed only with the sources permission', () =>
      Effect.gen(function* () {
        const { client } = yield* staffVisitor(editing)

        const refused = yield* Effect.flip(
          client.AdminExamBlueprints.GetManagedExamBlueprints({ query: {} }),
        )

        expect(refused).toEqual(new StaffPermissionRequired())
      }),
    )

    it.effect('are published and assigned only when valid', () =>
      Effect.gen(function* () {
        const { client } = yield* staffVisitor(managing)
        const api = client.AdminExamBlueprints
        const pathId = yield* pathOf(examlessConfiguration)
        const documentId = yield* addExamDocument(pathId)
        const otherDocumentId = yield* addExamDocument(yield* pathOf(examConfiguration))

        yield* addExamQuestion(pathId, documentId)

        const payload = (passThreshold: number) => ({
          durationMinutes: ExamDurationMinutes.make(30),
          passThreshold: QuestionCount.make(passThreshold),
          sections: [
            {
              name: ExamSectionName.make('Law'),
              questionCount: QuestionCount.make(2),
              documentIds: [documentId],
            },
          ],
        })

        const refused = yield* Effect.flip(api.PublishExamBlueprint({ payload: payload(3) }))

        expect(refused).toEqual(new ExamBlueprintRefused({ reason: examThresholdOutOfRange }))

        const { id, version } = yield* api.PublishExamBlueprint({ payload: payload(1) })
        const params = { blueprintId: id }

        yield* api.AssignExamBlueprint({ params: { ...params, pathId } })

        const next = yield* api.PublishExamBlueprintVersion({ params, payload: payload(2) })

        const outside = yield* Effect.flip(
          api.PublishExamBlueprintVersion({
            params,
            payload: {
              ...payload(1),
              sections: [{ ...payload(1).sections[0]!, documentIds: [otherDocumentId] }],
            },
          }),
        )

        const preview = yield* api.GetExamBlueprintPathPreview({ params: { ...params, pathId } })
        const current = yield* api.GetManagedExamBlueprint({ params })

        const listed = yield* api.GetManagedExamBlueprints({
          query: { limit: PageLimit.make(100) },
        })

        expect(next.version).toBe(version + 1)
        expect(preview.sections).toMatchObject([{ questionCount: 2, availableQuestionCount: 1 }])
        expect(preview.violation).toBeNull()
        expect(listed.meta.total).toBeGreaterThanOrEqual(1)
        expect(current).toMatchObject({
          version: next.version,
          passThreshold: 2,
          pathIds: [pathId],
        })
        expect(outside).toEqual(new ExamBlueprintRefused({ reason: examDocumentOutsidePath }))

        const missing = yield* Effect.flip(
          api.PublishExamBlueprintVersion({
            params: { blueprintId: unknownBlueprintId },
            payload: payload(1),
          }),
        )

        expect(missing).toEqual(new ManagedExamBlueprintNotFound())
      }),
    )
  })
})
