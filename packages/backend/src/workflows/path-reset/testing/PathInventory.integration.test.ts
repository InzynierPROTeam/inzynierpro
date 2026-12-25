import { expect } from '@effect/vitest'
import { Effect, Layer } from 'effect'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { integration } from '~backend/testing/SharedApi.js'

import { pathTableStatements } from './PathTableStatements.js'

const resetTables = [
  'daily_plan_settings',
  'daily_plans',
  'mock_exam_attempts',
  'oral_learning_events',
  'oral_learning_rounds',
  'oral_question_coverage',
  'oral_review_states',
  'oral_study_sessions',
  'user_qualification_checklist_marks',
  'user_qualification_checklists',
  'written_learning_events',
  'written_learning_rounds',
  'written_question_coverage',
  'written_review_states',
  'written_study_sessions',
]

const keptTables = [
  'exam_feedback',
  'question_reports',
  'recalled_question_sets',
  'user_exam_goals',
  'user_qualification_paths',
  'xp_events',
]

integration('per-path data inventory', shared => {
  shared.layer(onTestDatabase(Layer.empty))(it => {
    it.effect('resets or deliberately keeps every private per-path table', () =>
      Effect.gen(function* () {
        const statements = yield* pathTableStatements
        const tables = yield* statements.findPrivatePathTables()

        expect(tables.map(({ tableName }) => tableName)).toEqual(
          [...resetTables, ...keptTables].sort(),
        )
      }),
    )
  })
})
