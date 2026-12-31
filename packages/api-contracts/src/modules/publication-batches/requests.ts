import { Uuid } from '@inzpro/domain/common/id'
import { CandidateKind } from '@inzpro/domain/modules/candidates/candidate'
import { Schema } from 'effect'
import { PublishDraftPayload } from '~api-contracts/modules/learning-content/requests.js'

export const PublishBatchPayload = Schema.Struct({
  kind: CandidateKind,
  groupId: Uuid,
  drafts: Schema.NonEmptyArray(
    Schema.Struct({ questionId: Uuid, revisionId: Uuid, ...PublishDraftPayload.fields }),
  ),
})
