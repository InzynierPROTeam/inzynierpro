import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { PathScopeVersion } from '@inzpro/domain/modules/learning-content/path-scope'
import {
  ReferenceDocumentId,
  ReferenceDocumentKind,
} from '@inzpro/domain/modules/learning-content/reference-document'
import { KnowledgeDepth } from '@inzpro/domain/modules/learning-content/syllabus'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import {
  pathScopeDocuments,
  pathScopeVersions,
  pathScopeVersionSessions,
  referenceDocuments,
} from '~backend/database/tables/sources.js'

import { StudiedPathScope } from '../../domain/PathScopeModel.js'

const PathDocument = Schema.Struct({
  id: ReferenceDocumentId,
  abbreviation: Schema.NonEmptyString,
  title: Schema.NonEmptyString,
})

const VersionRow = Schema.Struct({
  version: PathScopeVersion,
  label: Schema.NonEmptyString,
  sessionIds: Schema.Array(ExamSessionId),
})

const ListedDocumentRow = Schema.Struct({
  version: PathScopeVersion,
  documentId: ReferenceDocumentId,
  depth: Schema.OptionFromNullOr(KnowledgeDepth),
  partialScope: Schema.OptionFromNullOr(Schema.NonEmptyString),
})

const AppliedDocumentRow = Schema.Struct({
  documentId: ReferenceDocumentId,
  kind: ReferenceDocumentKind,
  editionId: Schema.OptionFromNullOr(DocumentEditionId),
  depth: Schema.OptionFromNullOr(KnowledgeDepth),
  partialScope: Schema.OptionFromNullOr(Schema.NonEmptyString),
  coveredUnits: Schema.Array(DocumentSectionAddress),
})

export const makePathScopeReadStatements = (sql: SqlClient.SqlClient) => ({
  findDocuments: SqlSchema.findAll({
    Request: QualificationPathId,
    Result: PathDocument,
    execute: pathId => sql`
      SELECT ${referenceDocuments.id}, ${referenceDocuments.abbreviation}, ${referenceDocuments.title}
      FROM ${pathScopeDocuments}
      JOIN ${referenceDocuments} ON ${referenceDocuments.id} = ${pathScopeDocuments.documentId}
      WHERE ${pathScopeDocuments.qualificationPathId} = ${pathId}
      GROUP BY ${referenceDocuments.id}
      ORDER BY MIN(${pathScopeDocuments.position}) FILTER (
          WHERE ${pathScopeDocuments.scopeVersionId} = path_scope_version(${pathId}, NULL)
        ) NULLS LAST,
        MIN(${pathScopeDocuments.position}), ${referenceDocuments.id}
    `,
  }),
  findVersions: SqlSchema.findAll({
    Request: QualificationPathId,
    Result: VersionRow,
    execute: pathId => sql`
      SELECT ${pathScopeVersions.version}, ${pathScopeVersions.label},
        ARRAY(
          SELECT ${pathScopeVersionSessions.examSessionId}
          FROM ${pathScopeVersionSessions}
          WHERE ${pathScopeVersionSessions.scopeVersionId} = ${pathScopeVersions.id}
          ORDER BY ${pathScopeVersionSessions.examSessionId}
        ) AS session_ids
      FROM ${pathScopeVersions}
      WHERE ${pathScopeVersions.qualificationPathId} = ${pathId}
      ORDER BY ${pathScopeVersions.version} DESC
    `,
  }),
  findListedDocuments: SqlSchema.findAll({
    Request: QualificationPathId,
    Result: ListedDocumentRow,
    execute: pathId => sql`
      SELECT ${pathScopeVersions.version}, ${pathScopeDocuments.documentId},
        ${pathScopeDocuments.depth}, ${pathScopeDocuments.partialScope}
      FROM ${pathScopeDocuments}
      JOIN ${pathScopeVersions} ON ${pathScopeVersions.id} = ${pathScopeDocuments.scopeVersionId}
      WHERE ${pathScopeDocuments.qualificationPathId} = ${pathId}
      ORDER BY ${pathScopeVersions.version}, ${pathScopeDocuments.position}
    `,
  }),
  findApplyingDocuments: SqlSchema.findAll({
    Request: Schema.Struct({
      pathId: QualificationPathId,
      sessionId: Schema.OptionFromNullOr(ExamSessionId),
    }),
    Result: AppliedDocumentRow,
    execute: ({ pathId, sessionId }) => sql`
      SELECT ${pathScopeDocuments.documentId}, ${referenceDocuments.kind},
        ${pathScopeDocuments.editionId}, ${pathScopeDocuments.depth},
        ${pathScopeDocuments.partialScope}, ${pathScopeDocuments.coveredUnits}
      FROM ${pathScopeDocuments}
      JOIN ${referenceDocuments} ON ${referenceDocuments.id} = ${pathScopeDocuments.documentId}
      WHERE ${pathScopeDocuments.scopeVersionId} = path_scope_version(${pathId}, ${sessionId})
      ORDER BY ${pathScopeDocuments.position}
    `,
  }),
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
