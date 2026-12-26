import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { EliBuildId } from '@inzpro/domain/modules/learning-content/eli-build'
import {
  SyllabusEditionId,
  SyllabusInterpretationId,
  SyllabusSeriesId,
} from '@inzpro/domain/modules/learning-content/syllabus'
import { Schema } from 'effect'
import { type SqlClient, SqlSchema } from 'effect/sql'
import {
  documentEditions,
  eliBuilds,
  syllabusConfirmations,
  syllabusReadings,
  syllabusEditions,
  syllabusEditionSessions,
  syllabusInterpretations,
  syllabusItemPaths,
  syllabusItems,
  syllabusSeries,
} from '~backend/database/tables/sources.js'
import { offsetQuery } from '~backend/runtime/database/OffsetPagination.js'
import * as Table from '~backend/runtime/database/Table.js'

const series = syllabusSeries.as('s')

const editions = syllabusEditions.as('e')

const sessions = syllabusEditionSessions.as('es')

const interpretations = syllabusInterpretations.as('i')

const items = syllabusItems.as('it')

const paths = syllabusItemPaths.as('ip')

const builds = eliBuilds.as('b')

const built = documentEditions.as('d')

const readings = syllabusReadings.as('r')

const confirmations = syllabusConfirmations.as('c')

const listedSeries = Table.select(series.pick('id', 'generalChamberId', 'kind', 'name'))

const listedEdition = Table.select(
  editions.pick(
    'id',
    'seriesId',
    'number',
    'publishedOn',
    'stateDate',
    'previousEditionId',
    'pdfAssetId',
  ),
)

const listedSession = Table.select(sessions.pick('editionId', 'examSessionId'))

const listedInterpretation = Table.select({
  ...interpretations.pick('id', 'version'),
  savedAt: interpretations.createdAt,
})

const listedReading = Table.select(readings.pick('unreadableRows', 'readAt'))

const listedConfirmation = Table.select(confirmations.pick('confirmedAt'))

const listedItem = Table.select(
  items.pick('position', 'title', 'target', 'partialScope', 'coveredUnits'),
)

const listedPath = Table.select(paths.pick('position', 'qualificationPathId', 'depth'))

const editionIdentity = Table.select(editions.pick('id'))

const outcome = Table.select({
  buildId: builds.id,
  failureReason: builds.failureReason,
  editionId: builds.editionId,
  documentId: Table.nullable(built.documentId),
})

export const makeSyllabusReadStatements = (sql: SqlClient.SqlClient) => ({
  findAllSeries: SqlSchema.findAll({
    Request: Schema.Void,
    Result: listedSeries.Result,
    execute: () => sql`
      SELECT ${listedSeries.columns}
      FROM ${series}
      ORDER BY ${series.generalChamberId}, ${series.kind}
    `,
  }),
  findSeries: SqlSchema.findOneOption({
    Request: SyllabusSeriesId,
    Result: listedSeries.Result,
    execute: id => sql`
      SELECT ${listedSeries.columns}
      FROM ${series}
      WHERE ${series.id} = ${id}
      LIMIT 1
    `,
  }),
  paginateEditions: offsetQuery(sql, {
    Request: Schema.OptionFromNullOr(SyllabusSeriesId),
    Result: listedEdition.Result,
    sort: {
      columns: { publishedOn: editions.publishedOn },
      defaultColumn: 'publishedOn',
      uniqueColumn: editions.id,
      defaultDirection: 'desc',
    },
    rows: seriesId => sql`
      SELECT ${listedEdition.columns}
      FROM ${editions}
      WHERE ${seriesId === null ? sql`TRUE` : sql`${editions.seriesId} = ${seriesId}`}
    `,
  }),
  findEdition: SqlSchema.findOneOption({
    Request: SyllabusEditionId,
    Result: listedEdition.Result,
    execute: id => sql`
      SELECT ${listedEdition.columns}
      FROM ${editions}
      WHERE ${editions.id} = ${id}
      LIMIT 1
    `,
  }),
  findSessions: SqlSchema.findAll({
    Request: Schema.NonEmptyArray(SyllabusEditionId),
    Result: listedSession.Result,
    execute: ids => sql`
      SELECT ${listedSession.columns}
      FROM ${sessions}
      WHERE ${sessions.editionId} IN ${sql.in(ids)}
      ORDER BY ${sessions.examSessionId}
    `,
  }),
  findLatestEditionUntil: SqlSchema.findOneOption({
    Request: Schema.Struct({ seriesId: SyllabusSeriesId, publishedOn: DateTimeUtc }),
    Result: editionIdentity.Result,
    execute: ({ seriesId, publishedOn }) => sql`
      SELECT ${editionIdentity.columns}
      FROM ${editions}
      WHERE ${editions.seriesId} = ${seriesId}
        AND ${editions.publishedOn} <= ${publishedOn}
      ORDER BY ${editions.publishedOn} DESC, ${editions.id} DESC
      LIMIT 1
    `,
  }),
  findLatestInterpretation: SqlSchema.findOneOption({
    Request: SyllabusEditionId,
    Result: listedInterpretation.Result,
    execute: editionId => sql`
      SELECT ${listedInterpretation.columns}
      FROM ${interpretations}
      WHERE ${interpretations.editionId} = ${editionId}
      ORDER BY ${interpretations.version} DESC
      LIMIT 1
    `,
  }),
  findLatestConfirmed: SqlSchema.findOneOption({
    Request: Schema.Struct({ seriesId: SyllabusSeriesId, excluded: SyllabusInterpretationId }),
    Result: listedInterpretation.Result,
    execute: ({ seriesId, excluded }) => sql`
      SELECT ${listedInterpretation.columns}
      FROM ${confirmations}
      JOIN ${interpretations} ON ${interpretations.id} = ${confirmations.interpretationId}
      JOIN ${editions} ON ${editions.id} = ${interpretations.editionId}
      WHERE ${editions.seriesId} = ${seriesId}
        AND ${interpretations.id} <> ${excluded}
      ORDER BY ${confirmations.confirmedAt} DESC, ${interpretations.id} DESC
      LIMIT 1
    `,
  }),
  findReading: SqlSchema.findOneOption({
    Request: SyllabusEditionId,
    Result: listedReading.Result,
    execute: editionId => sql`
      SELECT ${listedReading.columns}
      FROM ${readings}
      WHERE ${readings.editionId} = ${editionId}
    `,
  }),
  findConfirmation: SqlSchema.findOneOption({
    Request: SyllabusInterpretationId,
    Result: listedConfirmation.Result,
    execute: id => sql`
      SELECT ${listedConfirmation.columns}
      FROM ${confirmations}
      WHERE ${confirmations.interpretationId} = ${id}
    `,
  }),
  findItems: SqlSchema.findAll({
    Request: SyllabusInterpretationId,
    Result: listedItem.Result,
    execute: id => sql`
      SELECT ${listedItem.columns}
      FROM ${items}
      WHERE ${items.interpretationId} = ${id}
      ORDER BY ${items.position}
    `,
  }),
  findItemPaths: SqlSchema.findAll({
    Request: SyllabusInterpretationId,
    Result: listedPath.Result,
    execute: id => sql`
      SELECT ${listedPath.columns}
      FROM ${paths}
      WHERE ${paths.interpretationId} = ${id}
      ORDER BY ${paths.position}, ${paths.qualificationPathId}
    `,
  }),
  findBuildOutcomes: SqlSchema.findAll({
    Request: Schema.NonEmptyArray(EliBuildId),
    Result: outcome.Result,
    execute: ids => sql`
      SELECT ${outcome.columns}
      FROM ${builds}
      LEFT JOIN ${built} ON ${built.id} = ${builds.editionId}
      WHERE ${builds.id} IN ${sql.in(ids)}
    `,
  }),
})
