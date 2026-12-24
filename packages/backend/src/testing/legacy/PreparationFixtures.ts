import type { ChangeDailyPlanSettingsPayload } from '@inzpro/api-contracts/modules/daily-plan/requests'
import { CompleteOnboardingPayload } from '@inzpro/api-contracts/modules/preparation/requests'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { Effect, Schema, Option } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { attachPathDocument } from '~backend/modules/learning-content/application/AttachPathDocumentCommand.js'
import { LearningContentRepository } from '~backend/modules/learning-content/application/LearningContentRepository.js'
import { QualificationCatalogueReader } from '~backend/modules/qualifications/application/ports/QualificationCatalogueReader.js'
import type { TestApi, TestVisitor } from '~backend/testing/legacy/ApiServer.js'
import { fixtureReferenceDocument } from '~backend/testing/legacy/ContentFixtures.js'
import { runFixture } from '~backend/testing/legacy/RunFixture.js'

import { technicalConfiguration } from './Preparation.js'

export const studySessionSpecialization = '60000000-0000-7000-8000-000000000011'

const materialUpdateKind = '70000000-0000-7000-8000-000000000002'

const materialUpdateSpecializations = {
  materialUpdates: '60000000-0000-7000-8000-000000000006',
  otherMaterialUpdates: '60000000-0000-7000-8000-000000000007',
  writtenPublication: '60000000-0000-7000-8000-000000000003',
  oralDrafts: studySessionSpecialization,
} as const

const resolveSeededPath = (configuration: typeof CompleteOnboardingPayload.Encoded) =>
  Effect.gen(function* () {
    const qualificationCatalogueReader = yield* QualificationCatalogueReader
    const config = yield* Schema.decodeEffect(CompleteOnboardingPayload)(configuration)
    const path = yield* qualificationCatalogueReader.resolve(config)

    const { id: pathId } = yield* Option.match(path, {
      onNone: () => Effect.die(new Error('Missing seeded fixture path')),
      onSome: Effect.succeed,
    })

    return { pathId, config }
  })

export const seededFixturePath = (configuration: typeof CompleteOnboardingPayload.Encoded) =>
  runFixture(resolveSeededPath(configuration))

export const setFixtureDailyPlanTarget = async (
  api: TestApi,
  visitor: TestVisitor,
  pathId: string,
  dailyQuestionCount: number,
  part: 'written' | 'oral' = 'written',
) => {
  const studyPath = part === 'oral' ? `${pathId}/oral` : pathId

  const response = await visitor.jar.fetch(
    new URL(`/api/v1/study/paths/${studyPath}/daily-plan/settings`, api.baseUrl),
    {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        expectedVersion: 1,
        preference: { mode: 'daily_count', dailyQuestionCount },
      } satisfies typeof ChangeDailyPlanSettingsPayload.Encoded),
    },
  )

  if (!response.ok) {
    throw new Error(
      `Fixture daily plan setup failed (${response.status}): ${await response.text()}`,
    )
  }
}

export const createStudyFixture = (
  specializationId = '60000000-0000-7000-8000-000000000003',
  qualificationKindId: string = technicalConfiguration.qualificationKindId,
) =>
  runFixture(
    Effect.gen(function* () {
      const learningContentRepository = yield* LearningContentRepository

      const documentId = yield* Schema.decodeEffect(ReferenceDocumentId)(
        SecureRandom.uuidV7Unsafe(),
      )

      const { pathId, config } = yield* resolveSeededPath({
        ...technicalConfiguration,
        specializationId,
        qualificationKindId,
      })

      yield* learningContentRepository.createDocument(
        fixtureReferenceDocument(documentId, 'Test-only threshold document'),
      )
      yield* attachPathDocument(pathId, documentId)

      return { pathId, documentId, config }
    }),
  )

export const createMaterialUpdateFixture = (
  publisher: keyof typeof materialUpdateSpecializations,
) => createStudyFixture(materialUpdateSpecializations[publisher], materialUpdateKind)
