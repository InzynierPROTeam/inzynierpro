import {
  iarpMazowieckaDistrictChamberCode,
  iarpSlaskaDistrictChamberCode,
  type DistrictChamberCode,
  piibMalopolskaDistrictChamberCode,
  piibMazowieckaDistrictChamberCode,
} from '@inzpro/domain/modules/exam-calendar/district-chamber'
import {
  officialRegionalSource,
  recollectionRegionalSource,
  type RegionalSourceKind,
} from '@inzpro/domain/modules/learning-content/regional-question-link'
import { Effect } from 'effect'
import { SqlClient } from 'effect/sql'

import { catalogueId } from './CatalogueId.js'
import { catalogueDistrictChambers } from './ChamberCatalogue.js'

const regionalLinks: ReadonlyArray<{
  readonly chamber: DistrictChamberCode
  readonly questionNumber: number
  readonly sourceKind: RegionalSourceKind
}> = [
  {
    chamber: piibMazowieckaDistrictChamberCode,
    questionNumber: 1,
    sourceKind: recollectionRegionalSource,
  },
  {
    chamber: piibMazowieckaDistrictChamberCode,
    questionNumber: 2,
    sourceKind: officialRegionalSource,
  },
  {
    chamber: piibMazowieckaDistrictChamberCode,
    questionNumber: 5,
    sourceKind: recollectionRegionalSource,
  },
  {
    chamber: piibMazowieckaDistrictChamberCode,
    questionNumber: 9,
    sourceKind: recollectionRegionalSource,
  },
  {
    chamber: piibMalopolskaDistrictChamberCode,
    questionNumber: 3,
    sourceKind: officialRegionalSource,
  },
  {
    chamber: piibMalopolskaDistrictChamberCode,
    questionNumber: 7,
    sourceKind: recollectionRegionalSource,
  },
  {
    chamber: iarpMazowieckaDistrictChamberCode,
    questionNumber: 1,
    sourceKind: officialRegionalSource,
  },
  {
    chamber: iarpMazowieckaDistrictChamberCode,
    questionNumber: 4,
    sourceKind: recollectionRegionalSource,
  },
  {
    chamber: iarpMazowieckaDistrictChamberCode,
    questionNumber: 10,
    sourceKind: recollectionRegionalSource,
  },
  {
    chamber: iarpSlaskaDistrictChamberCode,
    questionNumber: 6,
    sourceKind: officialRegionalSource,
  },
  {
    chamber: iarpSlaskaDistrictChamberCode,
    questionNumber: 11,
    sourceKind: recollectionRegionalSource,
  },
]

export const seedOralRegionalLinks = Effect.fn('Seed.OralRegionalLinks.seedOralRegionalLinks')(
  function* () {
    const sql = yield* SqlClient.SqlClient

    for (const link of regionalLinks) {
      const chamber = catalogueDistrictChambers.find(entry => entry.code === link.chamber)

      if (chamber === undefined) {
        return yield* Effect.die(new Error(`Missing seeded district chamber ${link.chamber}`))
      }

      yield* sql`INSERT INTO oral_question_regional_links (question_id,district_chamber_id,source_kind)
    VALUES (${catalogueId('33', link.questionNumber)},${chamber.id},${link.sourceKind}) ON CONFLICT DO NOTHING`
    }
  },
)
