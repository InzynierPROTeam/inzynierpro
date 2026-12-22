import { Effect } from 'effect'
import { SqlClient } from 'effect/sql'

export default Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient
  yield* sql`CREATE TABLE daily_learning_activity (
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    study_day timestamptz(3) NOT NULL,
    answer_count integer NOT NULL CHECK (answer_count > 0),
    qualified_at timestamptz(3),
    created_at timestamptz(3) NOT NULL DEFAULT now(),
    updated_at timestamptz(3) NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, study_day)
  )`
  yield* sql`CREATE TRIGGER daily_learning_activity_updated_at BEFORE UPDATE ON daily_learning_activity FOR EACH ROW EXECUTE FUNCTION set_updated_at()`
  yield* sql`CREATE TABLE learning_streaks (
    user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    current_streak integer NOT NULL CHECK (current_streak > 0),
    longest_streak integer NOT NULL CHECK (longest_streak >= current_streak),
    last_qualifying_day timestamptz(3) NOT NULL,
    created_at timestamptz(3) NOT NULL DEFAULT now(),
    updated_at timestamptz(3) NOT NULL DEFAULT now()
  )`
  yield* sql`CREATE TRIGGER learning_streaks_updated_at BEFORE UPDATE ON learning_streaks FOR EACH ROW EXECUTE FUNCTION set_updated_at()`
  yield* sql`CREATE TABLE streak_bridge_events (
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    event_key text NOT NULL,
    reason text NOT NULL CHECK (reason IN ('streak_milestone', 'passed_mock_exam', 'completed_round', 'missed_day')),
    study_day timestamptz(3) NOT NULL,
    bridge_change integer NOT NULL,
    created_at timestamptz(3) NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, event_key),
    CHECK ((reason = 'missed_day') = (bridge_change < 0))
  )`
  yield* sql`CREATE INDEX streak_bridge_events_missed_days ON streak_bridge_events (user_id, study_day) WHERE reason = 'missed_day'`
  yield* sql`CREATE TABLE streak_bridge_balances (
    user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    bridge_count integer NOT NULL CHECK (bridge_count >= 0),
    created_at timestamptz(3) NOT NULL DEFAULT now(),
    updated_at timestamptz(3) NOT NULL DEFAULT now()
  )`
  yield* sql`CREATE TRIGGER streak_bridge_balances_updated_at BEFORE UPDATE ON streak_bridge_balances FOR EACH ROW EXECUTE FUNCTION set_updated_at()`
  yield* sql`CREATE TABLE xp_events (
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    award_key text NOT NULL,
    amount integer NOT NULL CHECK (amount > 0),
    reason text NOT NULL CHECK (reason IN (
      'written_answer','oral_self_assessment','quiz_check','exam_answer','exam_finished',
      'round_completed','badge'
    )),
    badge_code text,
    awarded_at timestamptz(3) NOT NULL,
    qualification_path_id uuid NOT NULL REFERENCES qualification_paths(id),
    exam_session_id uuid NOT NULL REFERENCES exam_sessions(id),
    created_at timestamptz(3) NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, award_key),
    CHECK ((reason = 'badge') = (badge_code IS NOT NULL))
  )`
  yield* sql`CREATE INDEX xp_events_user_awarded_at ON xp_events (user_id, awarded_at)`
  yield* sql`CREATE TABLE user_period_xp (
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    period_kind text NOT NULL CHECK (period_kind IN ('week', 'month', 'exam_session', 'all_time')),
    period_key text NOT NULL,
    total integer NOT NULL CHECK (total > 0),
    reached_at timestamptz(3) NOT NULL,
    created_at timestamptz(3) NOT NULL DEFAULT now(),
    updated_at timestamptz(3) NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, period_kind, period_key)
  )`
  yield* sql`CREATE INDEX user_period_xp_ranking ON user_period_xp (period_kind, period_key, total DESC, reached_at, user_id)`
  yield* sql`CREATE TRIGGER user_period_xp_updated_at BEFORE UPDATE ON user_period_xp FOR EACH ROW EXECUTE FUNCTION set_updated_at()`
})
