import { UserId } from '@inzpro/domain/modules/identity/user'
import { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { SessionQuestionPosition } from '@inzpro/domain/modules/learning/study-session'
import { pathOralQuestionScope } from '@inzpro/domain/modules/oral-study/oral-study-session'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Effect, Layer, Option, Schema } from 'effect'
import { commands } from '~backend/layers.js'
import { endOralSession } from '~backend/modules/oral-study/application/EndOralSessionCommand.js'
import { OralStudyReader } from '~backend/modules/oral-study/application/OralStudyReader.js'
import { startOralSession } from '~backend/modules/oral-study/application/StartOralSessionCommand.js'
import { submitOralSelfAssessment } from '~backend/modules/oral-study/application/SubmitOralSelfAssessmentCommand.js'
import { testDatabaseLayer } from '~backend/testing/DatabaseLayer.js'

import { catalogueTestTime, fixedWallClockLayer } from '../Clock.js'

const [userId, pathId, categoryId] = Schema.decodeUnknownSync(
  Schema.Tuple([UserId, QualificationPathId, OralQuestionCategoryId]),
)(process.argv.slice(2))

const services = commands.pipe(Layer.provide(testDatabaseLayer))

await Effect.runPromise(
  Effect.gen(function* () {
    const session = yield* startOralSession(
      userId,
      pathId,
      categoryId,
      QuestionCount.make(4),
      pathOralQuestionScope,
    )

    const oralStudyReader = yield* OralStudyReader

    for (let index = 1; index <= session.questionCount; index++) {
      const position = SessionQuestionPosition.make(index)

      const question = Option.getOrThrow(
        yield* oralStudyReader.sessionQuestion(userId, pathId, session.id, position, Option.none()),
      )

      yield* submitOralSelfAssessment(
        userId,
        pathId,
        session.id,
        position,
        question.oralRevisionId,
        'hard',
      )
    }

    yield* endOralSession(userId, pathId, session.id)
  }).pipe(
    Effect.provide(
      Layer.merge(services, fixedWallClockLayer(DateTime.subtract(catalogueTestTime, { days: 2 }))),
    ),
    Effect.scoped,
  ),
)
