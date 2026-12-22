import { RuleTester } from 'oxlint/plugins-dev'

import { dateBoundariesRule } from './date-boundaries.ts'

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } })
const dto = '/repo/packages/api-contracts/src/modules/preparation/responses.ts'
const client = '/repo/apps/platform/src/features/start/Tile.ts'
const backend = '/repo/packages/backend/src/modules/preparation/application/ChangeGoalCommand.ts'
const mappers = '/repo/packages/backend/src/modules/preparation/http/Mappers.ts'
const model = '/repo/packages/backend/src/modules/preparation/domain/PreparationModel.ts'

tester.run('conventions/date-boundaries', dateBoundariesRule, {
  valid: [
    { filename: client, code: 'const day = formatWarsawIsoDate(edition.effectiveFrom)' },
    { filename: client, code: 'const at = pickedDayToUtcIsoDateTime(day)' },
    { filename: client, code: "const parts = value.split('-')" },
    { filename: client, code: "const at = '2024-01-01T00:00:00Z'" },
    { filename: client, code: "const title = name + 'Title'" },
    { filename: client.replace('.ts', '.test.ts'), code: "const at = day + 'T00:00:00Z'" },
    {
      filename: '/repo/packages/api-contracts/src/modules/study/requests/session.ts',
      code: "import { Schema } from 'effect'; const Q = Schema.FiniteFromString.pipe(Schema.decodeTo(Schema.Int))",
    },

    {
      filename: dto,
      code: "import { Schema } from 'effect'; const Goal = Schema.Struct({at: UtcIsoDateTime, optional: Schema.NullOr(UtcIsoDateTime)})",
    },
    { filename: client, code: "import {formatDateTime} from '@inzpro/utils/date'" },
    { filename: client, code: "import type {DateTime} from 'effect'" },
    {
      filename: backend,
      code: "import {UserExamGoal} from '~backend/modules/preparation/domain/PreparationModel.js'",
    },
    {
      filename: mappers,
      code: "import {UtcIsoDateTime} from '@inzpro/domain/common/date-time'",
    },
    {
      filename: '/repo/packages/api-contracts/src/utils/pagination.ts',
      code: "import {Schema} from 'effect'; const limit = Schema.FiniteFromString.pipe(Schema.decodeTo(PageLimit))",
    },
    {
      filename: '/repo/packages/api-contracts/src/modules/study/requests.ts',
      code: "import {Schema} from 'effect'; const position = Schema.FiniteFromString.pipe(Schema.decodeTo(SessionQuestionPosition))",
    },
    { filename: client.replace('.ts', '.test.ts'), code: "import {DateTime} from 'effect'" },
  ],
  invalid: [
    {
      filename: client,
      code: "edition.effectiveFrom.split('T')[0]",
      errors: [{ messageId: 'manualIso' }],
    },
    {
      filename: '/repo/apps/admin/src/features/sources/form.ts',
      code: "date?.split('T')[0]",
      errors: [{ messageId: 'manualIso' }],
    },
    {
      filename: client,
      code: "UtcIsoDateTime.make(day + 'T00:00:00.000Z')",
      errors: [{ messageId: 'manualIso' }],
    },
    {
      filename: client,
      code: 'const end = `${day}T23:59:59Z`',
      errors: [{ messageId: 'manualIso' }],
    },
    {
      filename: client,
      code: 'const start = `${day}T${time}Z`',
      errors: [{ messageId: 'manualIso' }],
    },
    {
      filename: '/repo/packages/api-contracts/src/modules/study/responses/session.ts',
      code: "import { Schema } from 'effect'; const Q = Schema.OptionFromNullOr(Schema.String)",
      errors: [{ messageId: 'json' }],
    },

    {
      filename: '/repo/packages/api-contracts/src/modules/study/responses.ts',
      code: "import {Schema} from 'effect'; const position = Schema.FiniteFromString.pipe(Schema.decodeTo(SessionQuestionPosition))",
      errors: [{ messageId: 'json' }],
    },
    {
      filename: '/repo/packages/api-contracts/src/modules/study/requests.ts',
      code: "import {Schema} from 'effect'; const at = Schema.String.pipe(Schema.decodeTo(Schema.DateTimeUtcFromString))",
      errors: [{ messageId: 'json' }, { messageId: 'json' }],
    },
    {
      filename: '/repo/packages/api-contracts/src/utils/pagination.ts',
      code: "import {Schema} from 'effect'; const at = Schema.String.pipe(Schema.decodeTo(Schema.DateTimeUtcFromString))",
      errors: [{ messageId: 'json' }, { messageId: 'json' }],
    },
    {
      filename: backend,
      code: 'interface Goal {writtenAt: string}',
      errors: [{ messageId: 'backend' }],
    },
    {
      filename: model,
      code: "import {Schema} from 'effect'; const Goal = Schema.Struct({writtenAt: Schema.String})",
      errors: [{ messageId: 'backend' }],
    },
    {
      filename: dto,
      code: "import * as Dates from '@inzpro/domain/common/date-time'; const Goal = Dates.DateTimeUtc",
      errors: [{ messageId: 'json' }],
    },

    {
      filename: dto,
      code: "import {Schema as S} from 'effect'; const Goal = S.Struct({at: S.DateTimeUtcFromString})",
      errors: [{ messageId: 'json' }],
    },
    {
      filename: dto,
      code: "import * as S from 'effect/Schema'; const Goal = S.OptionFromNullOr(S.String)",
      errors: [{ messageId: 'json' }],
    },
    {
      filename: dto,
      code: "import {DateTimeUtc as Codec} from '@inzpro/domain/common/date-time'",
      errors: [{ messageId: 'json' }],
    },
    {
      filename: dto,
      code: "import {OptionFromNullOr as optional} from 'effect/Schema'",
      errors: [{ messageId: 'json' }],
    },
    {
      filename: dto,
      code: "import {Schema} from 'effect'; const Goal = Schema.String.pipe(Schema.decodeTo(Internal))",
      errors: [{ messageId: 'json' }],
    },
    {
      filename: client.replaceAll('/', '\\'),
      code: "import {DateTime as DT} from 'effect'",
      errors: [{ messageId: 'client' }],
    },
    {
      filename: client,
      code: "import * as E from 'effect'; E.DateTime.makeUnsafe(value)",
      errors: [{ messageId: 'client' }],
    },
    {
      filename: client,
      code: "import * as DT from 'effect/DateTime'",
      errors: [{ messageId: 'client' }],
    },
    {
      filename: client,
      code: 'const start = {serializationAdapters: [adapter]}',
      errors: [{ messageId: 'serializer' }],
    },
    {
      filename: backend,
      code: "import {UtcIsoDateTime} from '@inzpro/domain/common/date-time'",
      errors: [{ messageId: 'backend' }],
    },
  ],
})
