import { describe, expect, it } from '@effect/vitest'
import { Option } from 'effect'

import * as SharedResponseMapper from './SharedResponseMapper.js'

const reference = {
  documentCode: 'kodeks',
  documentAbbreviation: 'KB',
  documentTitle: 'Kodeks budowlany',
  address: Option.some('art:1'),
  page: Option.none(),
  kind: 'essential',
  isCritical: false,
  isLinked: true,
  excerpt: Option.none(),
  historicalEditionId: Option.none<string>(),
}

const map = (value: typeof reference) =>
  // SAFETY: a reference without an excerpt needs no brands and no asset addresses.
  SharedResponseMapper.toQuestionReferenceResponse(value as never, new Map() as never)

describe('a question reference response', () => {
  it('spells absent values as null and leaves the historical edition out', () => {
    expect(map(reference)).toStrictEqual({
      document: { code: 'kodeks', abbreviation: 'KB', title: 'Kodeks budowlany' },
      address: 'art:1',
      page: null,
      kind: 'essential',
      isCritical: false,
      isLinked: true,
      excerpt: null,
    })
  })

  it('names the edition a historical reference was made against', () => {
    expect(map({ ...reference, historicalEditionId: Option.some('edition') })).toMatchObject({
      historicalEditionId: 'edition',
    })
  })
})
