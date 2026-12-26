import { UserId } from '@inzpro/domain/modules/identity/user'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import { pathScopeVersions, pathScopeVersionSessions } from '~backend/database/tables/sources.js'

import { StudiedPathScope } from '../../domain/PathScopeModel.js'

export const makePathScopeReadStatements = (sql: SqlClient.SqlClient) => ({
  findStudiedScope: SqlSchema.findOneOption({
    Request: Schema.Struct({ userId: UserId, pathId: QualificationPathId }),
    Result: StudiedPathScope,
    execute: ({ userId, pathId }) => sql`
      WITH learner AS (
        SELECT learner_exam_session(${userId}, ${pathId}) AS session_id
      )
      SELECT ${pathScopeVersions.label},
        EXISTS (
          SELECT 1
          FROM ${pathScopeVersionSessions}
          JOIN ${pathScopeVersions.as('listed')} ON ${pathScopeVersions.as('listed').id} = ${pathScopeVersionSessions.scopeVersionId}
          WHERE ${pathScopeVersions.as('listed').qualificationPathId} = ${pathId}
        ) AS names_sessions,
        EXISTS (
          SELECT 1
          FROM ${pathScopeVersionSessions}
          WHERE ${pathScopeVersionSessions.scopeVersionId} = ${pathScopeVersions.id}
            AND ${pathScopeVersionSessions.examSessionId} = learner.session_id
        ) AS names_learner_session,
        learner.session_id IS NOT NULL AS learner_has_session
      FROM learner
      JOIN ${pathScopeVersions} ON ${pathScopeVersions.id} = path_scope_version(${pathId}, learner.session_id)
      LIMIT 1
    `,
  }),
})
