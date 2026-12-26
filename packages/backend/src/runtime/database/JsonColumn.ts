import { Schema } from 'effect'
import { Model } from 'effect/schema'

export const jsonColumn = <S extends Schema.Top>(schema: S) =>
  Model.Field({
    select: schema,
    insert: Schema.fromJsonString(schema),
    update: Schema.fromJsonString(schema),
  })

export const nullableJsonColumn = <S extends Schema.Top>(schema: S) => {
  const stored = Schema.OptionFromNullOr(Schema.fromJsonString(schema))

  return Model.Field({ select: Schema.OptionFromNullOr(schema), insert: stored, update: stored })
}
