import { CreateTaskPayload } from '@inzpro/api-contracts/modules/work-items/requests'
import { CatalogueQuestion } from '@inzpro/api-contracts/modules/work-items/responses'
import { Schema } from 'effect'
import { m } from '~admin/paraglide/messages.js'

export const TaskDraft = Schema.Struct({
  ...CreateTaskPayload.fields,
  title: CreateTaskPayload.fields.title.annotate({ message: m['work.invalidTitle']() }),
  targets: Schema.mutable(Schema.Array(Schema.toType(CatalogueQuestion))),
})

export type TaskDraft = typeof TaskDraft.Type
