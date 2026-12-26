import { Schema, Struct } from 'effect'
import { Statement } from 'effect/sql'

const definition = Symbol('backend/runtime/database/Table')

type Model = {
  readonly fields: Schema.Struct.Fields
  readonly insert: { readonly fields: Schema.Struct.Fields }
  readonly update: { readonly fields: Schema.Struct.Fields }
}

export type Column<S extends Schema.Constraint = Schema.Constraint> = Statement.Fragment & {
  readonly key: string
  readonly schema: S
}

type Columns<F extends Schema.Struct.Fields> = { readonly [K in keyof F]: Column<F[K]> }

type Defined = {
  readonly [definition]: { readonly name: string; readonly model: Model }
}

export type Table<M extends Model> = Statement.Fragment &
  Defined &
  Columns<M['fields']> & {
    readonly as: (alias: string) => Table<M>
    readonly pick: <const K extends keyof M['fields']>(
      ...keys: ReadonlyArray<K>
    ) => Pick<Columns<M['fields']>, K>
    readonly insertSchema: <const K extends keyof M['insert']['fields']>(
      ...keys: ReadonlyArray<K>
    ) => Schema.Struct<Pick<M['insert']['fields'], K>>
    readonly updateSchema: <const K extends keyof M['update']['fields']>(
      ...keys: ReadonlyArray<K>
    ) => Schema.Struct<Pick<M['update']['fields'], K>>
  }

const column = <S extends Schema.Constraint>(
  key: string,
  schema: S,
  segments: ReadonlyArray<Statement.Segment>,
): Column<S> => Object.assign(Statement.fragment(segments), { key, schema })

export const make = <M extends Model>(name: string, model: M, alias?: string): Table<M> => {
  const qualifier = alias ?? name

  // SAFETY: the entries hold one column for every field of the model, under the same key.
  const columns = Object.fromEntries(
    Object.entries(model.fields).map(([key, schema]) => [
      key,
      column(key, schema, [Statement.identifier(`${qualifier}.${key}`)]),
    ]),
  ) as Columns<M['fields']>

  const reference =
    alias === undefined
      ? [Statement.identifier(name)]
      : [Statement.identifier(name), Statement.literal(' AS '), Statement.identifier(alias)]

  return Object.assign(Statement.fragment(reference), columns, {
    [definition]: { name, model },
    as: (next: string) => make(name, model, next),
    pick: <const K extends keyof M['fields']>(...keys: ReadonlyArray<K>) =>
      // SAFETY: the entries hold exactly the requested columns, in the requested order.
      Object.fromEntries(keys.map(key => [key, columns[key]])) as Pick<Columns<M['fields']>, K>,
    insertSchema: <const K extends keyof M['insert']['fields']>(...keys: ReadonlyArray<K>) =>
      Schema.Struct(
        Struct.pick<M['insert']['fields'], ReadonlyArray<K>>(model.insert.fields, keys),
      ),
    updateSchema: <const K extends keyof M['update']['fields']>(...keys: ReadonlyArray<K>) =>
      Schema.Struct(
        Struct.pick<M['update']['fields'], ReadonlyArray<K>>(model.update.fields, keys),
      ),
  })
}

export const definitionOf = (table: Defined) => table[definition]

export const expression =
  <S extends Schema.Constraint>(schema: S) =>
  (text: TemplateStringsArray, ...parts: ReadonlyArray<Statement.Fragment | string>): Column<S> =>
    column('', schema, [
      Statement.literal('('),
      ...text.flatMap((chunk, index) => {
        const part = parts[index]

        if (part === undefined) {
          return [Statement.literal(chunk)]
        }

        return Statement.isFragment(part)
          ? [Statement.literal(chunk), ...part.segments]
          : [Statement.literal(chunk), Statement.parameter(part)]
      }),
      Statement.literal(')'),
    ])

export const nullable = <S extends Schema.Constraint>({ key, schema, segments }: Column<S>) =>
  column(key, Schema.NullOr(schema), segments)

export const select = <const S extends Readonly<Record<string, Column>>>(selection: S) => {
  const entries = Object.entries(selection)

  const columns = Statement.csv(
    entries.map(([key, selected]) =>
      key === selected.key
        ? selected
        : Statement.fragment([
            ...selected.segments,
            Statement.literal(' AS '),
            Statement.identifier(key),
          ]),
    ),
  )

  const fields = Object.fromEntries(entries.map(([key, { schema }]) => [key, schema]))

  return {
    columns,
    // SAFETY: each key keeps the schema of the column selected under it.
    Result: Schema.Struct(fields) as Schema.Struct<{ readonly [K in keyof S]: S[K]['schema'] }>,
  }
}

export const names = (...columns: ReadonlyArray<Column>) =>
  Statement.csv(columns.map(({ key }) => Statement.fragment([Statement.identifier(key)])))

export const assignExcluded = (...columns: ReadonlyArray<Column>) =>
  Statement.csv(
    columns.map(({ key }) =>
      Statement.fragment([
        Statement.identifier(key),
        Statement.literal(' = '),
        Statement.identifier(`excluded.${key}`),
      ]),
    ),
  )
