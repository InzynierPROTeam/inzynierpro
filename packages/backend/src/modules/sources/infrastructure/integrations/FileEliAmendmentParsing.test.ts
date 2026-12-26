import { describe, expect, it } from '@effect/vitest'
import { DateTime, Option } from 'effect'

import * as FileEliAmendmentParsing from './FileEliAmendmentParsing.js'

const accepted = 'DU/1994/414'

const act = (commencement: string, instruction = '') => `
  <div class="unit unit_arti" data-id="arti_1">
    <div class="unit-inner">
      <div data-template="xText">W ustawie z dnia 7 lipca 1994 r. – <a class="pro-lexlink" href="/eli/${accepted}/text.html">Prawo budowlane</a> wprowadza się następujące zmiany:</div>
      <div class="unit unit_pint" data-id="1">
        <div class="unit-inner"><div data-template="xText">${instruction}</div></div>
      </div>
    </div>
  </div>
  <div class="unit unit_arti" data-id="arti_2">
    <div class="unit-inner"><div data-template="xText">${commencement}</div></div>
  </div>
`

const read = (html: string) =>
  FileEliAmendmentParsing.readEliAmendingArticles(html, [accepted], 'Prawo budowlane', ['1'])

const commencementsOf = (commencement: string) =>
  read(act(commencement))[0]?.commencements.map(item => ({
    point: item.point,
    date: Option.getOrNull(Option.map(item.date, DateTime.formatIsoDateUtc)),
  }))

const general = 'Ustawa wchodzi w życie po upływie 30 dni od dnia ogłoszenia'

describe('commencement exceptions', () => {
  it.each([
    { situation: 'none', line: `${general}.`, commencements: [] },
    {
      situation: 'one exception',
      line: `${general}, z wyjątkiem art. 1 pkt 2, który wchodzi w życie z dniem 1 stycznia 2025 r.`,
      commencements: [{ point: 'pint_2', date: '2025-01-01' }],
    },
    {
      situation: 'two exceptions of one article on different days',
      line: `${general}, z wyjątkiem art. 1 pkt 2, który wchodzi w życie z dniem 1 stycznia 2025 r., oraz art. 1 pkt 3 lit. a, który wchodzi w życie z dniem 1 lipca 2025 r.`,
      commencements: [
        { point: 'pint_2', date: '2025-01-01' },
        { point: 'pint_3/lett_a', date: '2025-07-01' },
      ],
    },
    {
      situation: 'a later exception for another article',
      line: `${general}, z wyjątkiem art. 7, który wchodzi w życie z dniem 1 stycznia 2025 r., oraz art. 1, który wchodzi w życie z dniem 1 lipca 2025 r.`,
      commencements: [{ point: '', date: '2025-07-01' }],
    },
    {
      situation: 'a range, which leaves the date to a person',
      line: `${general}, z wyjątkiem art. 1–3, które wchodzą w życie z dniem 1 stycznia 2025 r.`,
      commencements: [{ point: '', date: null }],
    },
    {
      situation: 'an exception counted in days',
      line: `${general}, z wyjątkiem art. 1 pkt 2, który wchodzi w życie po upływie 6 miesięcy.`,
      commencements: [{ point: 'pint_2', date: null }],
    },
  ])('reads $situation', ({ line, commencements }) => {
    expect(commencementsOf(line)).toEqual(commencements)
  })
})

describe('amending instructions', () => {
  it.each([
    {
      instruction: 'uchyla się art. 5;',
      operation: 'repeal',
      address: 'art:5',
    },
    {
      instruction: 'w art. 5 w ust. 2 wyrazy „stary” zastępuje się wyrazami „nowy”;',
      operation: 'replaceWords',
      address: 'art:5/ust:2',
    },
    {
      instruction: 'uchyla się art. 5 i 6;',
      operation: undefined,
      address: 'art:5',
    },
  ])('reads "$instruction"', ({ instruction, operation, address }) => {
    const [point] = read(act(`${general}.`, instruction))[0]?.points ?? []

    expect(Option.getOrNull(point?.address ?? Option.none())).toBe(address)
    expect(point?.instruction?.operation === undefined).toBe(operation === undefined)
  })

  it('leaves an article that names another act unconfirmed', () => {
    const [article] = FileEliAmendmentParsing.readEliAmendingArticles(
      act(`${general}.`),
      ['DU/2000/1'],
      'Prawo budowlane',
      ['1'],
    )

    expect(article).toEqual({
      article: '1',
      targetConfirmed: false,
      commencements: [],
      points: [],
    })
  })
})
