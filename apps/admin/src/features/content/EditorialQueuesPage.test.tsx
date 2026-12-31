// @vitest-environment jsdom
import { readFileSync } from 'node:fs'

import { contentEditPermission } from '@inzpro/domain/common/permission'
import { contentProposalsKeys } from '@inzpro/queries/modules/content-proposals/keys'
import { expect, test, vi, afterEach } from 'vitest'

import { EditorialQueuesPage } from './EditorialQueuesPage'
import { staffPage, userId, press } from './test/RouteHarness'

const page = staffPage('ai-work', '/ai-work')

afterEach(() => {
  window.history.replaceState(null, '', '/')
})

test.each([
  [
    '/praca-z-ai',
    'Kopiuj polecenie',
    'Poprawki',
    'nowej rozmowie',
    'Weryfikacja',
    'Ilustracje',
    'ręcznie',
  ],
  [
    '/en/ai-work',
    'Copy prompt',
    'Corrections',
    'new conversation',
    'Verification',
    'Illustrations',
    'manually',
  ],
])(
  'copies scoped instructions at %s',
  async (path, copy, corrections, separation, verification, images, manual) => {
    window.history.replaceState(null, '', path)
    const writeText = vi.fn(async (_value: string) => {})
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    page.preload(contentProposalsKeys.queues(userId, { payload: {} }), {
      editing: 7,
      verification: 2,
      corrections: 3,
      images: 1,
      published: 8,
      verified: 4,
      needsReview: 2,
      candidates: 12,
      converted: 3,
    })
    await page.render(EditorialQueuesPage, contentEditPermission)
    await press(copy)
    expect(writeText.mock.calls[0]?.[0]).toContain('next_candidates')
    await press(corrections)
    await press(copy)
    const prompt = writeText.mock.calls[1]?.[0]

    for (const part of [
      'read_guidelines',
      'next_drafts',
      'verification_failed',
      'correct_draft',
      separation,
      '5',
      '20',
      'needs_review',
    ]) {
      expect(prompt).toContain(part)
    }

    await press(verification)
    await press(copy)
    expect(writeText.mock.calls[2]?.[0]).toContain('state=awaiting_verification')
    await press(images)
    await press(copy)
    expect(writeText.mock.calls[3]?.[0]).toContain(manual)
    expect(writeText.mock.calls[3]?.[0]).toContain('PDF')

    if (path === '/en/ai-work') {
      const runbook = readFileSync('../../docs/editorial-agent-runbook.md', 'utf8')

      for (const [message] of writeText.mock.calls) {
        expect(runbook).toContain(message)
      }
    }
  },
)
