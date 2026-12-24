import { describe, expect, it } from '@effect/vitest'
import { officialConsolidatedText } from '@inzpro/domain/modules/learning-content/document-edition'
import { DateTime, Option, Result } from 'effect'

import * as FileEliStructureClient from './FileEliStructureClient.js'

const stateDate = DateTime.makeUnsafe('2025-01-01T00:00:00Z')

const article = (number: number, inner = `<div data-template="xText">Text ${number}.</div>`) =>
  `<div class="unit unit_arti" data-id="arti_${number}"><h3>Art. ${number}.</h3><div class="unit-inner">${inner}</div></div>`

const read = (html: string, textKind = 'official_consolidated' as const) =>
  FileEliStructureClient.importEliStructure(html, textKind, stateDate)

const outline = (html: string) =>
  Result.getOrThrow(read(html)).map(unit => [unit.address, Option.getOrNull(unit.parentAddress)])

describe('importEliStructure', () => {
  it('nests points under their article and keeps loose text in order', () => {
    const point =
      '<div class="unit unit_pint" data-id="pint_1"><h3>1)</h3><div class="unit-inner"><div data-template="xText">point</div></div></div>'

    expect(outline(`<p>preamble</p>${article(1, point)}${article(2)}`)).toEqual([
      ['txt:1', null],
      ['art:1', null],
      ['art:1/pkt:1', 'art:1'],
      ['art:2', null],
    ])
  })

  it('reads the parts after the base text as annexes with their tables', () => {
    const part = (id: number, content: string, heading = '') =>
      `<section id="part_${id}">${heading}<div class="part"><div class="block">${content}</div></div></section>`

    expect(
      outline(
        `<div class="parts">${part(1, article(1))}${part(2, '<p>intro</p><table><tr><td>a</td></tr></table>', '<h2 class="part">Annex</h2>')}</div>`,
      ),
    ).toEqual([
      ['art:1', null],
      ['zal:1', null],
      ['zal:1/tab:1', 'zal:1'],
    ])
  })

  it.each([
    { situation: 'no unit', html: '<p>only text</p>' },
    {
      situation: 'a unit of an unknown kind',
      html: '<div class="unit unit_what" data-id="what_1"></div>',
    },
  ])('refuses a page with $situation', ({ html }) => {
    expect(Result.isFailure(read(html))).toBe(true)
  })

  it('refuses a consolidated text that does not say which part it is', () => {
    expect(
      Result.isFailure(
        FileEliStructureClient.importEliStructure(
          '<div class="parts"><section id="part_1"></section></div>',
          officialConsolidatedText,
          stateDate,
        ),
      ),
    ).toBe(true)
  })
})
