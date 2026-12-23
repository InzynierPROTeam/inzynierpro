import { OralStudySessionSummary } from '@inzpro/api-contracts/modules/oral-study/responses'
import { Schema } from 'effect'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'

import { OralSessionResultCard } from './OralSessionResultCard'

test('shows the self-assessments of the session and no earned XP', () => {
  const summary = Schema.decodeSync(OralStudySessionSummary)({
    id: '10000000-0000-7000-8000-000000000001',
    kind: 'study',
    category: null,
    status: 'ended',
    progress: { total: 4, answered: 3, skipped: 1, percent: 100, currentQuestion: 4 },
    createdAt: '2026-11-13T12:00:00.000Z',
    endedAt: '2026-11-13T12:05:00.000Z',
    result: { hard: 2, medium: 1, easy: 0 },
  })

  const text = renderToStaticMarkup(<OralSessionResultCard summary={summary} />).replaceAll(
    /<[^>]+>/g,
    ' ',
  )

  expect(text).toMatch(/2 z 4.*1 z 4.*0 z 4.*Wycofane pytania/)
  expect(text).not.toContain('cegieł')
})
