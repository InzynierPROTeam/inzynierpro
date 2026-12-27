import { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import { QualificationKindId } from '@inzpro/domain/modules/qualification-paths/qualification-kind'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { QualificationScopeId } from '@inzpro/domain/modules/qualification-paths/qualification-scope'
import { SpecializationId } from '@inzpro/domain/modules/qualification-paths/specialization'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import {
  generalChambers,
  qualificationKinds,
  qualificationPaths,
  qualificationScopes,
  specializations,
} from '~backend/database/tables/qualifications.js'
import * as Table from '~backend/runtime/database/Table.js'

const found = Schema.Struct({})

const createdPath = Table.select(qualificationPaths.pick('id'))

const createdSpecialization = Table.select(specializations.pick('id'))

const createdKind = Table.select(qualificationKinds.pick('id'))

const createdScope = Table.select(qualificationScopes.pick('id'))

export const makePathCatalogueWriteStatements = (sql: SqlClient.SqlClient) => ({
  editSpecialization: SqlSchema.findAll({
    Request: Schema.Struct({
      id: SpecializationId,
      name: Schema.String,
      description: Schema.NullOr(Schema.String),
    }),
    Result: found,
    execute: ({ id, name, description }) => sql`
      UPDATE ${specializations}
      SET ${Table.names(specializations.name)} = ${name},
        ${Table.names(specializations.description)} = ${description}
      WHERE ${specializations.id} = ${id}
      RETURNING 1
    `,
  }),
  editKind: SqlSchema.findAll({
    Request: Schema.Struct({ id: QualificationKindId, name: Schema.String }),
    Result: found,
    execute: ({ id, name }) => sql`
      UPDATE ${qualificationKinds}
      SET ${Table.names(qualificationKinds.name)} = ${name}
      WHERE ${qualificationKinds.id} = ${id}
      RETURNING 1
    `,
  }),
  editScope: SqlSchema.findAll({
    Request: Schema.Struct({ id: QualificationScopeId, name: Schema.String }),
    Result: found,
    execute: ({ id, name }) => sql`
      UPDATE ${qualificationScopes}
      SET ${Table.names(qualificationScopes.name)} = ${name}
      WHERE ${qualificationScopes.id} = ${id}
      RETURNING 1
    `,
  }),
  findChamber: SqlSchema.findAll({
    Request: Schema.Struct({ id: GeneralChamberId }),
    Result: found,
    execute: ({ id }) => sql`
      SELECT 1 FROM ${generalChambers} WHERE ${generalChambers.id} = ${id}
    `,
  }),
  insertSpecialization: SqlSchema.findOneOption({
    Request: Schema.Struct({
      code: Schema.String,
      name: Schema.String,
      description: Schema.NullOr(Schema.String),
      generalChamberId: GeneralChamberId,
    }),
    Result: createdSpecialization.Result,
    execute: ({ code, name, description, generalChamberId }) => sql`
      INSERT INTO ${specializations} (${Table.names(
        specializations.code,
        specializations.name,
        specializations.description,
        specializations.generalChamberId,
      )})
      VALUES (${code}, ${name}, ${description}, ${generalChamberId})
      ON CONFLICT (${Table.names(specializations.code)}) DO NOTHING
      RETURNING ${createdSpecialization.columns}
    `,
  }),
  insertKind: SqlSchema.findOneOption({
    Request: Schema.Struct({
      code: Schema.String,
      name: Schema.String,
    }),
    Result: createdKind.Result,
    execute: ({ code, name }) => sql`
      INSERT INTO ${qualificationKinds} (${Table.names(
        qualificationKinds.code,
        qualificationKinds.name,
      )})
      VALUES (${code}, ${name})
      ON CONFLICT (${Table.names(qualificationKinds.code)}) DO NOTHING
      RETURNING ${createdKind.columns}
    `,
  }),
  insertScope: SqlSchema.findOneOption({
    Request: Schema.Struct({
      code: Schema.String,
      name: Schema.String,
    }),
    Result: createdScope.Result,
    execute: ({ code, name }) => sql`
      INSERT INTO ${qualificationScopes} (${Table.names(
        qualificationScopes.code,
        qualificationScopes.name,
      )})
      VALUES (${code}, ${name})
      ON CONFLICT (${Table.names(qualificationScopes.code)}) DO NOTHING
      RETURNING ${createdScope.columns}
    `,
  }),
  findParts: SqlSchema.findAll({
    Request: Schema.Struct({
      specializationId: SpecializationId,
      qualificationKindId: QualificationKindId,
      qualificationScopeId: QualificationScopeId,
    }),
    Result: found,
    execute: ({ specializationId, qualificationKindId, qualificationScopeId }) => sql`
      SELECT 1
      WHERE EXISTS (SELECT 1 FROM ${specializations} WHERE ${specializations.id} = ${specializationId})
        AND EXISTS (
          SELECT 1 FROM ${qualificationKinds}
          WHERE ${qualificationKinds.id} = ${qualificationKindId}
        )
        AND EXISTS (
          SELECT 1 FROM ${qualificationScopes}
          WHERE ${qualificationScopes.id} = ${qualificationScopeId}
        )
    `,
  }),
  insertPath: SqlSchema.findOneOption({
    Request: Schema.Struct({
      name: Schema.String,
      specializationId: SpecializationId,
      qualificationKindId: QualificationKindId,
      qualificationScopeId: QualificationScopeId,
    }),
    Result: createdPath.Result,
    execute: ({ name, specializationId, qualificationKindId, qualificationScopeId }) => sql`
      INSERT INTO ${qualificationPaths} (${Table.names(
        qualificationPaths.name,
        qualificationPaths.specializationId,
        qualificationPaths.qualificationKindId,
        qualificationPaths.qualificationScopeId,
      )})
      VALUES (${name}, ${specializationId}, ${qualificationKindId}, ${qualificationScopeId})
      ON CONFLICT DO NOTHING
      RETURNING ${createdPath.columns}
    `,
  }),
  updatePublication: SqlSchema.findAll({
    Request: Schema.Struct({ id: QualificationPathId, published: Schema.Boolean }),
    Result: found,
    execute: ({ id, published }) => sql`
      UPDATE ${qualificationPaths}
      SET ${Table.names(qualificationPaths.published)} = ${published}
      WHERE ${qualificationPaths.id} = ${id}
      RETURNING 1
    `,
  }),
})
