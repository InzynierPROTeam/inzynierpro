import { describe, expect, it } from '@effect/vitest'
import * as contracts from '@inzpro/api-contracts/modules/notifications/responses'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { BadgeCode } from '@inzpro/domain/modules/learning-xp/badge'
import { MaterialUpdateId } from '@inzpro/domain/modules/material-updates/material-update'
import {
  badgeEarnedNotification,
  materialUpdateNotification,
  NotificationId,
  reportResolvedNotification,
} from '@inzpro/domain/modules/notifications/notification'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { RecalledQuestionSetId } from '@inzpro/domain/modules/submissions/recalled-question-set'
import {
  EditorReply,
  recalledQuestionSetSubmission,
  resolvedSubmission,
} from '@inzpro/domain/modules/submissions/submission'
import { DateTime, Option, Schema } from 'effect'

import type { NotificationContent } from '../domain/Notification.js'
import * as NotificationResponseMapper from './NotificationResponseMapper.js'

const uuid = (suffix: number) => `0190a000-0000-7000-8000-00000000000${suffix}`

const counts = {
  updatedQuestionCount: QuestionCount.make(3),
  newQuestionCount: QuestionCount.make(1),
  withdrawnQuestionCount: QuestionCount.make(0),
}

const badgeCode = BadgeCode.make('streak_7')
const materialUpdateId = MaterialUpdateId.make(uuid(2))
const qualificationPathId = QualificationPathId.make(uuid(3))

const submission = {
  type: recalledQuestionSetSubmission,
  id: RecalledQuestionSetId.make(uuid(4)),
  status: resolvedSubmission,
} as const

const reply = EditorReply.make('Added')

const contents: ReadonlyArray<{
  readonly name: string
  readonly content: NotificationContent
  readonly shown: object
}> = [
  {
    name: 'an earned badge',
    content: { kind: badgeEarnedNotification, badgeCode },
    shown: { kind: badgeEarnedNotification, badge: { code: badgeCode } },
  },
  {
    name: 'updated material',
    content: {
      kind: materialUpdateNotification,
      materialUpdateId,
      qualificationPathId,
      ...counts,
    },
    shown: {
      kind: materialUpdateNotification,
      materialUpdate: { id: materialUpdateId, qualificationPathId, ...counts },
    },
  },
  {
    name: 'a submission resolved with a reply',
    content: {
      kind: reportResolvedNotification,
      submission: { ...submission, editorReply: Option.some(reply) },
    },
    shown: {
      kind: reportResolvedNotification,
      submission: { ...submission, editorReply: reply },
    },
  },
  {
    name: 'a submission resolved without a reply',
    content: {
      kind: reportResolvedNotification,
      submission: { ...submission, editorReply: Option.none() },
    },
    shown: {
      kind: reportResolvedNotification,
      submission: { ...submission, editorReply: null },
    },
  },
]

const id = NotificationId.make(uuid(1))
const createdAt = DateTime.makeUnsafe('2026-11-13T08:00:00.000Z')

describe('NotificationResponseMapper', () => {
  it.each(contents)('tells about $name as the contract does', ({ content, shown }) => {
    const response = NotificationResponseMapper.toResponse({
      id,
      content,
      createdAt,
      readAt: Option.none(),
    })

    expect(response).toStrictEqual({
      id,
      createdAt: '2026-11-13T08:00:00.000Z',
      readAt: null,
      ...shown,
    })
    expect(Schema.is(contracts.Notification)(response)).toBe(true)
  })

  it('tells when a notification was read', () => {
    const response = NotificationResponseMapper.toResponse({
      id,
      content: { kind: badgeEarnedNotification, badgeCode },
      createdAt,
      readAt: Option.some(DateTime.add(createdAt, { days: 1 })),
    })

    expect(response.readAt).toBe('2026-11-14T08:00:00.000Z')
  })
})
