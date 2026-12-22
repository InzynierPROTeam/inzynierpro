import { Effect } from 'effect'
import { expect, test } from 'vitest'
import { testDatabaseLayer } from '~backend/testing/DatabaseLayer.js'
import { userReferencingTables } from '~backend/testing/legacy/sql/DatabaseCatalogue.js'

const deletedTables = [
  'auth_accounts',
  'auth_sessions',
  'daily_learning_activity',
  'exam_feedback',
  'learning_streaks',
  'mock_exam_attempts',
  'notifications',
  'oral_daily_plan_settings',
  'oral_daily_plans',
  'oral_favorite_questions',
  'oral_learning_events',
  'oral_learning_rounds',
  'oral_question_coverage',
  'oral_question_notes',
  'oral_review_states',
  'oral_study_sessions',
  'staff_permissions',
  'streak_bridge_balances',
  'streak_bridge_events',
  'user_exam_goals',
  'user_period_xp',
  'user_qualification_checklist_marks',
  'user_qualification_checklists',
  'user_qualification_paths',
  'written_daily_plan_settings',
  'written_daily_plans',
  'written_favorite_questions',
  'written_learning_events',
  'written_learning_rounds',
  'written_question_coverage',
  'written_question_notes',
  'written_review_states',
  'written_study_sessions',
  'xp_events',
]

const anonymizedTables = [
  'app_reports',
  'question_reports',
  'question_revisions',
  'oral_knowledge_check_revisions',
  'oral_revisions',
  'oral_question_structure_changes',
  'recalled_question_sets',
  'staff_access_changes',
  'staff_activity',
  'work_items',
  'work_events',
  'work_redactions',
  'fragment_impact_decisions',
  'reference_check_verifications',
  'written_question_path_changes',
]

test('every table referencing a user is either deleted or anonymized with the account', async () => {
  const tables = await Effect.runPromise(
    userReferencingTables.pipe(Effect.provide(testDatabaseLayer), Effect.scoped),
  )

  expect(tables).toEqual([...deletedTables, ...anonymizedTables].sort())
})
