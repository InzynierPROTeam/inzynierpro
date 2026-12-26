import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { EliBuildId, EliBuildWarningKind } from '@inzpro/domain/modules/learning-content/eli-build'
import { Option, Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import {
  eliBuildInstructions,
  eliBuilds,
  eliBuildWarnings,
} from '~backend/database/tables/sources.js'
import * as Table from '~backend/runtime/database/Table.js'

const build = Table.select(eliBuilds.pick('id', 'identifier', 'amendments', 'editionId', 'report'))

const buildIdentity = Table.select(eliBuilds.pick('id'))

const warning = Table.select({
  ...eliBuildWarnings.pick(
    'buildId',
    'kind',
    'reason',
    'instruction',
    'address',
    'handled',
    'resolutionAddress',
  ),
  index: eliBuildWarnings.position,
})

const change = Table.select(
  eliBuildInstructions.pick('identifier', 'article', 'point', 'instruction', 'address'),
)

export const toWarning = ({ reason, instruction, ...row }: typeof warning.Result.Type) => ({
  ...row,
  ...(Option.isSome(reason) && { reason: reason.value }),
  ...(Option.isSome(instruction) && { instruction: instruction.value }),
})

export const makeEliBuildReadStatements = (sql: SqlClient.SqlClient) => ({
  find: SqlSchema.findOneOption({
    Request: EliBuildId,
    Result: build.Result,
    execute: id => sql`
      SELECT ${build.columns}
      FROM ${eliBuilds}
      WHERE ${eliBuilds.id} = ${id}
      LIMIT 1
    `,
  }),
  latest: SqlSchema.findOneOption({
    Request: eliBuilds.insertSchema('identifier', 'amendments'),
    Result: build.Result,
    execute: ({ identifier, amendments }) => sql`
      SELECT ${build.columns}
      FROM ${eliBuilds}
      WHERE ${eliBuilds.identifier} = ${identifier}
        AND ${eliBuilds.amendments} IS NOT DISTINCT FROM ${amendments}::jsonb
      ORDER BY ${eliBuilds.id} DESC
      LIMIT 1
    `,
  }),
  warnings: SqlSchema.findAll({
    Request: EliBuildId,
    Result: warning.Result,
    execute: id => sql`
      SELECT ${warning.columns}
      FROM ${eliBuildWarnings}
      WHERE ${eliBuildWarnings.buildId} = ${id}
      ORDER BY ${eliBuildWarnings.position}
    `,
  }),
  changes: SqlSchema.findAll({
    Request: EliBuildId,
    Result: change.Result,
    execute: id => sql`
      SELECT ${change.columns}
      FROM ${eliBuildInstructions}
      WHERE ${eliBuildInstructions.buildId} = ${id}
      ORDER BY ${eliBuildInstructions.position}
    `,
  }),
  firstEditionBuild: SqlSchema.findOneOption({
    Request: DocumentEditionId,
    Result: buildIdentity.Result,
    execute: id => sql`
      SELECT ${buildIdentity.columns}
      FROM ${eliBuilds}
      WHERE ${eliBuilds.editionId} = ${id}
      ORDER BY ${eliBuilds.id}
      LIMIT 1
    `,
  }),
  editionWarnings: SqlSchema.findAll({
    Request: DocumentEditionId,
    Result: warning.Result,
    execute: id => sql`
      SELECT ${warning.columns}
      FROM ${eliBuildWarnings}
      JOIN ${eliBuilds} ON ${eliBuilds.id} = ${eliBuildWarnings.buildId}
      WHERE ${eliBuilds.editionId} = ${id}
        AND (
          NOT ${eliBuildWarnings.handled}
          OR ${eliBuildWarnings.resolutionAddress} IS NOT NULL
        )
      ORDER BY ${eliBuildWarnings.buildId}, ${eliBuildWarnings.position}
    `,
  }),
  firstOpenWarning: SqlSchema.findOneOption({
    Request: Schema.Struct({
      editionId: DocumentEditionId,
      kind: Schema.OptionFromNullOr(EliBuildWarningKind),
    }),
    Result: Schema.Struct({}),
    execute: ({ editionId, kind }) => sql`
      SELECT 1
      FROM ${eliBuildWarnings}
      JOIN ${eliBuilds} ON ${eliBuilds.id} = ${eliBuildWarnings.buildId}
      WHERE ${eliBuilds.editionId} = ${editionId}
        AND NOT ${eliBuildWarnings.handled}
        AND ${kind === null ? sql`TRUE` : sql`${eliBuildWarnings.kind} = ${kind}`}
      LIMIT 1
    `,
  }),
})
