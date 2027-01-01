import { expect, it } from '@effect/vitest'
import { Uuid } from '@inzpro/domain/common/id'
import { QuestionDraftVersion } from '@inzpro/domain/modules/learning-content/question-draft'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { Option } from 'effect'

import * as PublicationBatchResponseMapper from './PublicationBatchResponseMapper.js'

const id = Uuid.make('0190a000-0000-7000-8000-000000000001')
const count = QuestionCount.make(1)

it('sends the previous revision of a draft as a value or null', () => {
  const draft = {
    questionId: id,
    revisionId: id,
    version: QuestionDraftVersion.make(1),
    origin: 'mcp',
    suggestion: 'substantive',
    withdrawn: false,
    title: 'Schody',
  } as const

  const response = PublicationBatchResponseMapper.toPublicationBatchResponse({
    kind: 'written',
    groupId: id,
    name: 'Warunki techniczne',
    fresh: count,
    fixes: count,
    converted: count,
    rejected: count,
    duplicates: count,
    drafts: [
      { ...draft, previousId: Option.none() },
      { ...draft, previousId: Option.some(id) },
    ],
  })

  expect(response.drafts.map(({ previousId }) => previousId)).toEqual([null, id])
})
