import { describe, expect, it } from '@effect/vitest'
import { EditorReply } from '@inzpro/domain/modules/submissions/submission'
import { Option } from 'effect'

import { appSource, itemOf, reportSource } from '../testing/WorkItemSamples.js'
import * as SourceOutcomePolicy from './SourceOutcomePolicy.js'

const reply = EditorReply.make('Poprawiliśmy odpowiedź.')
const other = EditorReply.make('To nie jest błąd.')

const refOf = ({ type, id }: typeof appSource) => ({ type, id })

const item = itemOf({ kind: 'task', sources: [reportSource, appSource] })

describe('SourceOutcomePolicy', () => {
  it.each([
    ['open', 'received'],
    ['in_progress', 'in_review'],
    ['done', 'resolved'],
    ['dismissed', 'rejected'],
  ] as const)('gives every source of an item turned %s the status %s', (status, expected) => {
    expect(
      SourceOutcomePolicy.statusOutcomes(item, status, Option.none(), []).map(
        outcome => outcome.status,
      ),
    ).toEqual([expected, expected])
  })

  it('answers each source with its own reply when it has one', () => {
    expect(
      SourceOutcomePolicy.statusOutcomes(item, 'done', Option.some(reply), [
        { sourceId: appSource.id, reply: other },
      ]),
    ).toEqual([
      { source: refOf(reportSource), status: 'resolved', reply: Option.some(reply) },
      { source: refOf(appSource), status: 'resolved', reply: Option.some(other) },
    ])
  })

  it('answers nothing when the closed item does not answer submissions', () => {
    const review = itemOf({ kind: 'edition_review', sources: [appSource] })

    expect(SourceOutcomePolicy.statusOutcomes(review, 'done', Option.none(), [])).toEqual([])
  })

  it.each([
    ['open', 'received'],
    ['in_progress', 'in_review'],
  ] as const)('gives transferred sources the state of the %s item', (status, expected) => {
    expect(SourceOutcomePolicy.transferOutcomes([reportSource], itemOf({ status }))).toEqual([
      { source: refOf(reportSource), status: expected, reply: Option.none() },
    ])
  })

  it('rejects a detached source with the reply', () => {
    expect(SourceOutcomePolicy.detachOutcome(reportSource, reply)).toEqual({
      source: refOf(reportSource),
      status: 'rejected',
      reply: Option.some(reply),
    })
  })
})
