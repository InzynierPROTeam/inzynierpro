import { Effect, Layer } from 'effect'
import { StudyReader } from '~backend/modules/written-study/application/StudyReader.js'

import { writtenDailyPlanReader } from './SqlDailyPlanReader.js'
import { writtenFavoritesReader } from './SqlFavoritesReader.js'
import { writtenMaterialReader } from './SqlMaterialReader.js'
import { writtenNotesReader } from './SqlNotesReader.js'
import { writtenQuestionDetailsReader } from './SqlQuestionDetailsReader.js'
import { writtenReviewReader } from './SqlReviewReader.js'
import { writtenSessionReader } from './SqlSessionReader.js'
import { writtenStatisticsReader } from './SqlStatisticsReader.js'

export const layer = Layer.effect(
  StudyReader,
  Effect.gen(function* () {
    const materialReader = yield* writtenMaterialReader
    const sessionReader = yield* writtenSessionReader
    const reviewReader = yield* writtenReviewReader
    const favoritesReader = yield* writtenFavoritesReader
    const dailyPlanReader = yield* writtenDailyPlanReader
    const statisticsReader = yield* writtenStatisticsReader
    const questionDetailsReader = yield* writtenQuestionDetailsReader
    const notesReader = yield* writtenNotesReader

    return StudyReader.of({
      ...materialReader,
      ...sessionReader,
      ...reviewReader,
      ...favoritesReader,
      ...dailyPlanReader,
      ...statisticsReader,
      ...questionDetailsReader,
      ...notesReader,
    })
  }),
)
