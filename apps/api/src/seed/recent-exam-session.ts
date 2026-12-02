import { addWarsawDays } from '@inzpro/utils/date'
import { DateTime, Effect } from 'effect'
import { SqlClient } from 'effect/sql'

import { catalogueId } from './catalogue-id.js'

export const recentArchitectsExamSession = catalogueId('90', 17)

export const recentEngineersExamSession = catalogueId('90', 18)

const daysSinceRecentWrittenExam = 7

const seedRecentExamSession = (id: string, generalChamberId: string) =>
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const written = addWarsawDays(yield* DateTime.now, -daysSinceRecentWrittenExam)
    const writtenAt = DateTime.formatIso(written)
    const oralPlanningAt = DateTime.formatIso(addWarsawDays(written, 14))
    const selectionClosesAt = DateTime.formatIso(addWarsawDays(written, 60))

    yield* sql`INSERT INTO exam_sessions (id,general_chamber_id,name,written_at,is_confirmed,oral_planning_at,selection_closes_at,published) VALUES (${id},${generalChamberId},'Sesja Nadzwyczajna',${writtenAt},true,${oralPlanningAt},${selectionClosesAt},true)
 ON CONFLICT (id) DO UPDATE SET name=EXCLUDED.name,written_at=EXCLUDED.written_at,is_confirmed=EXCLUDED.is_confirmed,oral_planning_at=EXCLUDED.oral_planning_at,selection_closes_at=EXCLUDED.selection_closes_at,published=EXCLUDED.published`
  })

export const seedRecentArchitectsExamSession = seedRecentExamSession(
  recentArchitectsExamSession,
  catalogueId('50', 2),
)

export const seedRecentEngineersExamSession = seedRecentExamSession(
  recentEngineersExamSession,
  catalogueId('50', 1),
)
