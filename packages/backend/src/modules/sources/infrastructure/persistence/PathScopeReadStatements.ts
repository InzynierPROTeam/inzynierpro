import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import {
  PathScopeVersion,
  PathScopeVersionId,
} from '@inzpro/domain/modules/learning-content/path-scope'
import {
  ReferenceDocumentId,
  ReferenceDocumentKind,
} from '@inzpro/domain/modules/learning-content/reference-document'
import {
  KnowledgeDepth,
  legalActsSyllabus,
  standardsSyllabus,
} from '@inzpro/domain/modules/learning-content/syllabus'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import {
  pathScopeDocuments,
  pathScopeVersions,
  pathScopeVersionSessions,
  referenceDocuments,
} from '~backend/database/tables/sources.js'
import * as Table from '~backend/runtime/database/Table.js'

import { StudiedPathScope } from '../../domain/PathScopeModel.js'

const PathDocument = Schema.Struct({
  id: ReferenceDocumentId,
  abbreviation: Schema.NonEmptyString,
  title: Schema.NonEmptyString,
})

const appliedVersion = Table.select(pathScopeVersions.pick('id', 'actsLabel', 'standardsLabel'))

const versionSession = Table.select({
  sessionId: pathScopeVersionSessions.examSessionId,
  ...pathScopeVersionSessions.pick('listKind'),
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
          SELECT DISTINCT ${pathScopeVersionSessions.examSessionId}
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
      ),
      named AS (
        SELECT ${pathScopeVersionSessions.listKind}
        FROM ${pathScopeVersionSessions}
        JOIN ${pathScopeVersions.as('listed')} ON ${pathScopeVersions.as('listed').id} = ${pathScopeVersionSessions.scopeVersionId}
        WHERE ${pathScopeVersions.as('listed').qualificationPathId} = ${pathId}
      ),
      studied AS (
        SELECT ${pathScopeVersionSessions.listKind}
        FROM learner
        JOIN ${pathScopeVersionSessions} ON ${pathScopeVersionSessions.examSessionId} = learner.session_id
        WHERE ${pathScopeVersionSessions.scopeVersionId} = path_scope_version(${pathId}, learner.session_id)
      )
      SELECT ${pathScopeVersions.actsLabel}, ${pathScopeVersions.standardsLabel},
        EXISTS (SELECT 1 FROM named WHERE named.list_kind = ${legalActsSyllabus}) AS names_acts_sessions,
        EXISTS (SELECT 1 FROM named WHERE named.list_kind = ${standardsSyllabus}) AS names_standards_sessions,
        EXISTS (SELECT 1 FROM studied WHERE studied.list_kind = ${legalActsSyllabus}) AS names_learner_acts_session,
        EXISTS (SELECT 1 FROM studied WHERE studied.list_kind = ${standardsSyllabus}) AS names_learner_standards_session,
        learner.session_id IS NOT NULL AS learner_has_session
      FROM learner
      JOIN ${pathScopeVersions} ON ${pathScopeVersions.id} = path_scope_version(${pathId}, learner.session_id)
      LIMIT 1
    `,
  }),
  findAppliedVersion: SqlSchema.findOneOption({
    Request: Schema.Struct({
      pathId: QualificationPathId,
      sessionId: Schema.OptionFromNullOr(ExamSessionId),
    }),
    Result: appliedVersion.Result,
    execute: ({ pathId, sessionId }) => sql`
      SELECT ${appliedVersion.columns}
      FROM ${pathScopeVersions}
      WHERE ${pathScopeVersions.id} = path_scope_version(${pathId}, ${sessionId})
      LIMIT 1
    `,
  }),
  findVersionSessions: SqlSchema.findAll({
    Request: PathScopeVersionId,
    Result: versionSession.Result,
    execute: versionId => sql`
      SELECT ${versionSession.columns}
      FROM ${pathScopeVersionSessions}
      WHERE ${pathScopeVersionSessions.scopeVersionId} = ${versionId}
      ORDER BY ${pathScopeVersionSessions.examSessionId}, ${pathScopeVersionSessions.listKind}
    `,
  }),
})
