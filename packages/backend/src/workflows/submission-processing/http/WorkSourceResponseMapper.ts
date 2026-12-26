import { dateTimeUtcToUtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { Option, type Effect } from 'effect'
import * as SharedPreviewResponseMapper from '~backend/modules/editorial-work/http/SharedPreviewResponseMapper.js'
import type { SubmissionRedaction } from '~backend/modules/submissions/public.js'
import type { ContentAssetAddresses } from '~backend/runtime/storage/ContentAssetService.js'

import type * as ListWorkSourcesQuery from '../application/ListWorkSourcesQuery.js'

type WorkSource = Effect.Success<ReturnType<typeof ListWorkSourcesQuery.execute>>['data'][number]

export const toWorkSourceResponse = (
  { preview: revision, ...source }: WorkSource & SharedPreviewResponseMapper.WithPreview,
  addresses: ContentAssetAddresses,
) => {
  const preview = Option.getOrNull(revision)
  const revisionId = Option.getOrNull(source.revisionId)

  return {
    ...source,
    recalls: source.recalls.map(recall => ({
      ...recall,
      note: Option.getOrNull(recall.note),
      assessment: Option.getOrNull(recall.assessment),
      questionId: Option.getOrNull(recall.questionId),
    })),

    revisionId,
    path: Option.getOrNull(source.path),
    category: Option.getOrNull(source.category),
    comment: Option.getOrNull(source.comment),
    text: Option.getOrNull(source.text),
    pageUrl: Option.getOrNull(source.pageUrl),
    clientVersion: Option.getOrNull(source.clientVersion),
    location: Option.getOrNull(source.location),
    locationId: Option.getOrNull(source.locationId),
    examSession: Option.getOrNull(source.examSession),
    chamber: Option.getOrNull(source.chamber),
    examPart: Option.getOrNull(source.examPart),
    editorReply: Option.getOrNull(source.editorReply),

    examDate: Option.getOrNull(Option.map(source.examDate, dateTimeUtcToUtcIsoDateTime)),
    ...SharedPreviewResponseMapper.toPreviewResponse(preview, addresses),
    current: preview?.current ?? null,

    questionId: preview?.questionId ?? null,
  }
}

export const toWorkRedactionResponse = (redaction: SubmissionRedaction) => ({
  ...redaction,
  expiresAt: dateTimeUtcToUtcIsoDateTime(redaction.expiresAt),
})
