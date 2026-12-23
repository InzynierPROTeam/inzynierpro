import { expect } from '@effect/vitest'
import { Effect, Layer } from 'effect'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { integration } from '~backend/testing/SharedApi.js'

import { anonymizedColumns, leftToUploadPurge, removedColumns } from './AccountInventory.js'
import { accountRecordStatements } from './AccountRecordStatements.js'

integration('account data inventory', shared => {
  shared.layer(onTestDatabase(Layer.empty))(it => {
    it.effect('decides what happens to every column that holds an account', () =>
      Effect.gen(function* () {
        const statements = yield* accountRecordStatements
        const columns = yield* statements.findUserColumns()

        const namesOf = (rules: ReadonlyArray<string>) =>
          columns.flatMap(({ tableName, columnName, onUserDelete }) =>
            rules.includes(onUserDelete) ? [`${tableName}.${columnName}`] : [],
          )

        expect(namesOf(['cascade', 'no foreign key'])).toEqual(
          [...removedColumns, ...leftToUploadPurge].sort(),
        )
        expect(namesOf(['set null'])).toEqual(anonymizedColumns)
        expect(namesOf(['other'])).toEqual([])
      }),
    )
  })
})
