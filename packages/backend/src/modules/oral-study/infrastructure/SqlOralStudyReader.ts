import { Effect, Layer } from 'effect'
import { OralStudyReader } from '~backend/modules/oral-study/application/OralStudyReader.js'

import { oralDailyPlanReader } from './SqlDailyPlanReader.js'
import { oralFavoritesReader } from './SqlFavoritesReader.js'
import { oralMaterialReader } from './SqlMaterialReader.js'
import { oralNotesReader } from './SqlNotesReader.js'
import { oralQuestionDetailsReader } from './SqlOralQuestionDetailsReader.js'
import { oralReviewReader } from './SqlReviewReader.js'
import { oralSessionReader } from './SqlSessionReader.js'
import { oralStatisticsReader } from './SqlStatisticsReader.js'

export const layer = Layer.effect(
  OralStudyReader,
  Effect.gen(function* () {
    const materialReader = yield* oralMaterialReader
    const favoritesReader = yield* oralFavoritesReader
    const sessionReader = yield* oralSessionReader
    const reviewReader = yield* oralReviewReader
    const dailyPlanReader = yield* oralDailyPlanReader
    const statisticsReader = yield* oralStatisticsReader
    const questionDetailsReader = yield* oralQuestionDetailsReader
    const notesReader = yield* oralNotesReader

    return OralStudyReader.of({
      ...materialReader,
      ...favoritesReader,
      ...sessionReader,
      ...reviewReader,
      ...dailyPlanReader,
      ...statisticsReader,
      ...questionDetailsReader,
      ...notesReader,
    })
  }),
)
