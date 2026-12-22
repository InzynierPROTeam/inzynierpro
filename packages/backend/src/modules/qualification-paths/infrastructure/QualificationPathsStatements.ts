import { Uuid } from '@inzpro/domain/common/id'
import { QualificationKindId } from '@inzpro/domain/modules/qualification-paths/qualification-kind'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import {
  QualificationScopeId,
  restrictedQualificationScopeCode,
} from '@inzpro/domain/modules/qualification-paths/qualification-scope'
import { SpecializationId } from '@inzpro/domain/modules/qualification-paths/specialization'
import { Option, Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import * as Table from '~backend/database/Table.js'
import {
  qualificationKinds,
  qualificationPaths,
  qualificationScopes,
  specializations,
} from '~backend/database/tables/qualification-paths.js'
import { cursorQuery } from '~backend/database/CursorPagination.js'
import {
  QualificationKind,
  QualificationScope,
  Specialization,
} from '~backend/modules/qualification-paths/domain/QualificationPathModel.js'

const paths = qualificationPaths.as('p')

const specialized = specializations.as('s')

const kinds = qualificationKinds.as('k')

const scopes = qualificationScopes.as('s')

const listedSpecialization = Table.select(specialized.pick('id', 'code', 'name', 'description'))

const listedKind = Table.select(kinds.pick('id', 'code', 'name'))

const listedScope = Table.select(scopes.pick('id', 'code', 'name'))

const ScopePage = Schema.Struct({ ...QualificationScope.fields, scopeOrder: Schema.Int })

const pathId = Table.select(qualificationPaths.pick('id'))

const resolvedPath = Table.select(qualificationPaths.pick('id', 'name'))

const lockedPath = Table.select(paths.pick('id'))

export const makeQualificationPathStatements = (sql: SqlClient.SqlClient) => {
  const scopeOrder = sql`CASE WHEN ${scopes.code} = ${restrictedQualificationScopeCode} THEN 0 ELSE 1 END`

  return {
    paginateSpecializations: cursorQuery(sql, {
      Request: Schema.Void,
      Result: Specialization,
      key: Schema.Struct({ id: Uuid }),
      order: [['id', specialized.id, 'asc']],
      rows: (_, window) => sql`
      SELECT ${listedSpecialization.columns}
      FROM ${specialized}
      WHERE EXISTS (
          SELECT 1
          FROM ${paths}
          WHERE ${paths.specializationId} = ${specialized.id}
            AND ${paths.published}
        )
        AND ${window.after}
      ORDER BY ${window.orderBy}
      LIMIT ${window.limit}
    `,
    }),
    paginateKinds: cursorQuery(sql, {
      Request: Schema.Struct({ specializationId: SpecializationId }),
      Result: QualificationKind,
      key: Schema.Struct({ id: Uuid }),
      order: [['id', kinds.id, 'asc']],
      rows: ({ specializationId }, window) => sql`
      SELECT ${listedKind.columns}
      FROM ${kinds}
      WHERE EXISTS (
          SELECT 1
          FROM ${paths}
          WHERE ${paths.qualificationKindId} = ${kinds.id}
            AND ${paths.specializationId} = ${specializationId}
            AND ${paths.published}
        )
        AND ${window.after}
      ORDER BY ${window.orderBy}
      LIMIT ${window.limit}
    `,
    }),
    paginateScopes: cursorQuery(sql, {
      Request: Schema.Struct({ specializationId: SpecializationId, kindId: QualificationKindId }),
      Result: ScopePage,
      key: Schema.Struct({ scopeOrder: Schema.Int, id: Uuid }),
      order: [
        ['scopeOrder', scopeOrder, 'asc'],
        ['id', scopes.id, 'asc'],
      ],
      rows: ({ specializationId, kindId }, window) => sql`
      SELECT ${listedScope.columns}, ${scopeOrder} AS scope_order
      FROM ${scopes}
      WHERE EXISTS (
          SELECT 1
          FROM ${paths}
          WHERE ${paths.qualificationScopeId} = ${scopes.id}
            AND ${paths.specializationId} = ${specializationId}
            AND ${paths.qualificationKindId} = ${kindId}
            AND ${paths.published}
        )
        AND ${window.after}
      ORDER BY ${window.orderBy}
      LIMIT ${window.limit}
    `,
    }),
    findPathIds: SqlSchema.findAll({
      Request: Schema.Struct({ after: Schema.Option(QualificationPathId), limit: Schema.Int }),
      Result: pathId.Result,
      execute: ({ after, limit }) => sql`
      SELECT ${pathId.columns}
      FROM ${qualificationPaths}
      ${Option.match(after, {
        onNone: () => sql``,
        onSome: id => sql`WHERE ${qualificationPaths.id} > ${id}`,
      })}
      ORDER BY ${qualificationPaths.id}
      LIMIT ${limit}
    `,
    }),
    resolve: SqlSchema.findOneOption({
      Request: Schema.Struct({
        specializationId: SpecializationId,
        qualificationKindId: QualificationKindId,
        qualificationScopeId: QualificationScopeId,
      }),
      Result: resolvedPath.Result,
      execute: ({ specializationId, qualificationKindId, qualificationScopeId }) => sql`
      SELECT ${resolvedPath.columns}
      FROM ${qualificationPaths}
      WHERE ${qualificationPaths.published}
        AND ${qualificationPaths.specializationId} = ${specializationId}
        AND ${qualificationPaths.qualificationKindId} = ${qualificationKindId}
        AND ${qualificationPaths.qualificationScopeId} = ${qualificationScopeId}
      LIMIT 1
    `,
    }),
    lock: SqlSchema.void({
      Request: QualificationPathId,
      execute: id => sql`
      SELECT ${lockedPath.columns}
      FROM ${paths}
      JOIN ${specialized} ON ${specialized.id} = ${paths.specializationId}
      WHERE ${paths.id} = ${id}
      LIMIT 1
      FOR SHARE OF p, s
    `,
    }),
    lockExclusively: SqlSchema.void({
      Request: QualificationPathId,
      execute: id => sql`
      SELECT ${pathId.columns}
      FROM ${qualificationPaths}
      WHERE ${qualificationPaths.id} = ${id}
      LIMIT 1
      FOR NO KEY UPDATE
    `,
    }),
  }
}
