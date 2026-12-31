import { UserId } from '@inzpro/domain/modules/identity/user'
import { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { SessionQuestionPosition } from '@inzpro/domain/modules/learning/study-session'
import { pathOralQuestionScope } from '@inzpro/domain/modules/oral-study/oral-study-session'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Effect, Layer, Option, Schema } from 'effect'
import { commands } from '~backend/layers.js'
import * as EndStudySessionCommand from '~backend/modules/oral-study/application/session/EndStudySessionCommand.js'
import * as GetSessionQuestionQuery from '~backend/modules/oral-study/application/session/GetSessionQuestionQuery.js'
import * as StartStudySessionCommand from '~backend/modules/oral-study/application/session/StartStudySessionCommand.js'
import * as SubmitSelfAssessmentCommand from '~backend/modules/oral-study/application/session/SubmitSelfAssessmentCommand.js'
import { testDatabaseLayer } from '~backend/testing/DatabaseLayer.js'

import { catalogueTestTime, fixedWallClockLayer } from '../Clock.js'

const [userId, pathId, categoryId] = Schema.decodeUnknownSync(
  Schema.Tuple([UserId, QualificationPathId, OralQuestionCategoryId]),
)(process.argv.slice(2))

const services = commands.pipe(Layer.provide(testDatabaseLayer))

await Effect.runPromise(
  Effect.gen(function* () {
    const questionCount = QuestionCount.make(4)

    const session = yield* StartStudySessionCommand.execute({
      group: Option.none(),
      userId,
      pathId,
      categoryId,
      questionCount,
      questionScope: pathOralQuestionScope,
    })

    const key = { userId, pathId, sessionId: session.id }

    for (let index = 1; index <= questionCount; index++) {
      const position = SessionQuestionPosition.make(index)

      const question = Option.getOrThrow(
        yield* GetSessionQuestionQuery.execute({ ...key, position }),
      )

      yield* SubmitSelfAssessmentCommand.execute({
        ...key,
        position,
        oralRevisionId: question.oralRevisionId,
        selfAssessment: 'hard',
      })
    }

    yield* EndStudySessionCommand.execute(key)
  }).pipe(
    Effect.provide(
      Layer.merge(services, fixedWallClockLayer(DateTime.subtract(catalogueTestTime, { days: 2 }))),
    ),
    Effect.scoped,
  ),
)
