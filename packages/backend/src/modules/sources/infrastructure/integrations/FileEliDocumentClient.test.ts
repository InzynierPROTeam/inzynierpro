import { readFile } from 'node:fs/promises'

import { originalText } from '@inzpro/domain/modules/learning-content/document-edition'
import { readEliIdentifier } from '@inzpro/domain/modules/learning-content/eli-identifier'
import { plainText } from '@inzpro/rich-content/rich-content'
import { DateTime, Effect, Layer, Option } from 'effect'
import { HttpClient } from 'effect/http'
import { describe, expect, it, test } from 'vitest'
import { recordedEli } from '~backend/testing/legacy/EliFixtures.js'

import { EliBaseTextService } from '../../application/EliBaseTextService.js'
import { EliDocumentClient } from '../../application/ports/EliDocumentClient.js'
import { applyEliInstruction } from '../../domain/EliAmendmentRules.js'
import * as FileEliAmendmentClient from './FileEliAmendmentClient.js'
import * as FileEliDocumentClient from './FileEliDocumentClient.js'
import * as HttpEliClient from './HttpEliClient.js'

const importAct = (input: string) =>
  Effect.runPromise(
    EliBaseTextService.use(service =>
      service.load(Option.getOrThrow(readEliIdentifier(input))),
    ).pipe(
      Effect.provide(
        EliBaseTextService.layer.pipe(
          Layer.provide([HttpEliClient.layer, FileEliDocumentClient.layer]),
        ),
      ),
      Effect.provideService(HttpClient.HttpClient, recordedEli),
    ),
  )

const wholeActTimeout = { timeout: 60_000 }

describe('ELI base texts', wholeActTimeout, () => {
  it('imports the official consolidated Building Law with stable citations, divisions and repeals', async () => {
    const act = await importAct('https://eli.gov.pl/eli/DU/2024/725/tj')

    const units = new Map<string, (typeof act.sections)[number]>(
      act.sections.map(section => [section.address, section]),
    )

    expect(act.documentIdentifier).toBe('DU/1994/414')
    expect(act.textKind).toBe('official_consolidated')
    expect(act.pdf.pageCount).toBeGreaterThan(50)
    expect(act.pdf.articleCount).toEqual(Option.some(233))
    expect(act.sections.filter(section => /^art:[^/]+$/.test(section.address))).toHaveLength(233)
    expect(units.get('rozdz:1')).toMatchObject({
      marker: Option.some('Rozdział 1'),
      title: Option.some('Przepisy ogólne'),
    })
    expect(units.get('art:5a')).toMatchObject({ parentAddress: Option.some('rozdz:1') })
    expect(units.get('art:5a/ust:1a')).toMatchObject({ marker: Option.some('1a.') })
    expect(units.get('art:3/pkt:16')).toMatchObject({ status: 'repealed' })
    expect(act.sections.some(section => /\/pkt:\d+\/lit:[a-z]+$/.test(section.address))).toBe(true)
    expect(units.has('zal:1')).toBe(true)
    expect(units.get('art:35/ust:1/pkt:1/lit:c')).toMatchObject({ status: 'in_force' })
    expect(units.size).toBe(act.sections.length)
    expect(units.get('art:5_1')).toMatchObject({
      marker: Option.some('Art. 5¹.'),
      status: 'repealed',
    })
    expect(units.get('art:14/ust:3/pkt:2/lit:a/tir:1')).toMatchObject({
      marker: Option.some('-'),
      parentAddress: Option.some('art:14/ust:3/pkt:2/lit:a'),
    })
    expect(plainText(Option.getOrThrow(units.get('art:3/txt:1')!.content))).toContain(
      'Ilekroć w ustawie',
    )
    expect(units.has('zal:1/tab:1')).toBe(true)
  })

  it('imports only the official PDF when ELI has no HTML for the consolidated act', async () => {
    const act = await importAct('DU/2025/418')

    expect(act.textKind).toBe('official_consolidated')
    expect(act.sections).toEqual([])
    expect(act.pdf.pageCount).toBeGreaterThan(50)
    expect(act.pdf.articleCount).toEqual(Option.none())
  })

  it('keeps the provisions quoted by an amending regulation inside the citing unit', async () => {
    const act = await importAct('DU/2020/1')
    expect(act.textKind).toBe('original')
    expect(act.sections.map(section => section.address)).toEqual(['txt:1', 'par:1', 'par:2'])
    expect(plainText(Option.getOrThrow(act.sections[0]!.content))).toContain('Na podstawie')
    const content = Option.getOrThrow(act.sections[1]!.content)
    expect(content.doc.content.some(block => block.type === 'blockquote')).toBe(true)
    expect(plainText(content)).toContain('Zgłoszenie celne o objęcie procedurą')
  })
})

test('imports nested division kinds and double tirets through the shared address grammar', async () => {
  const title = 'Przepisy ogólne'

  const unit = (id: string, marker: string, body: string) => {
    const kind = id.split('_')[0]

    return `<div class="unit unit_${kind}" data-id="${id}"><h3>${marker}</h3><div class="unit-inner">${body}</div></div>`
  }

  const enumeration = (content: string) =>
    `<ul data-template="xEnum"><li><div>–</div>${content}</li></ul>`

  const text = `<div data-template="xText">${title}</div>`
  const provisions = unit('para_1', '§ 1.', enumeration(text + enumeration(text)))
  const divisions = ['schp_i', 'chpt_i', 'bran_i', 'titl_i', 'book_i', 'part_i']
  const html = divisions.reduce((body, id) => unit(id, id, body), provisions)

  const sections = await Effect.runPromise(
    EliDocumentClient.use(parser =>
      parser.sections(html, {
        textKind: originalText,
        stateDate: DateTime.makeUnsafe('2024-01-01'),
      }),
    ).pipe(Effect.provide(FileEliDocumentClient.layer)),
  )

  expect(sections.map(section => section.address)).toEqual([
    'cz:i',
    'cz:i/ks:i',
    'cz:i/ks:i/tyt:i',
    'cz:i/ks:i/tyt:i/dz:i',
    'cz:i/ks:i/tyt:i/dz:i/rozdz:i',
    'cz:i/ks:i/tyt:i/dz:i/rozdz:i/odd:i',
    'par:1',
    'par:1/tir:1',
    'par:1/tir:1/dtir:1',
  ])
})

test(
  'applies the PIIB 1/2026 changed units from transcribed official amendment excerpts',
  wholeActTimeout,
  async () => {
    const title = 'Prawo budowlane'

    const html = await Promise.all(
      ['1080', '1535'].map(position =>
        readFile(
          new URL(
            `../../../../testing/fixtures/eli/piib-2026-1-${position}-excerpt.html`,
            import.meta.url,
          ),
          'utf8',
        ),
      ),
    )

    const imported = await importAct('DU/2024/725')

    const proceedings = html.flatMap(source =>
      FileEliAmendmentClient.readEliAmendingArticles(
        source,
        ['DU/1994/414', 'DU/2025/418'],
        title,
        undefined,
      ),
    )

    const changes = proceedings.flatMap(article => article.points)
    expect(changes.map(change => Option.getOrNull(change.address))).toEqual([
      'art:29/ust:2/pkt:24',
      'art:29/ust:2/pkt:29',
      'art:29/ust:4/pkt:4',
      'art:62a/ust:5a',
      'art:3/pkt:3',
    ])

    const sections = changes.reduce((sections, change) => {
      expect(change.instruction, change.text).toBeDefined()
      const amended = applyEliInstruction(sections, change.instruction!)
      expect(amended, change.text).toBeDefined()

      return amended!
    }, imported.sections)

    const units = new Map<string, (typeof sections)[number]>(
      sections.map(section => [section.address, section]),
    )

    expect(units.get('art:62a/ust:5a/pkt:2')).toBeDefined()
    expect(plainText(Option.getOrThrow(units.get('art:3/pkt:3')!.content))).toContain(
      'biogazowni rolniczej',
    )
  },
)

test('warns about ambiguous target articles and rejects compound replacements', async () => {
  const html = await readFile(
    new URL('../../../../testing/fixtures/eli/fixture-amendment.html', import.meta.url),
    'utf8',
  )

  const compound = html.replace(
    'art. 2 otrzymuje brzmienie:',
    'art. 2 otrzymuje brzmienie i uchyla się art. 5:',
  )

  const mixed = compound.replace(
    '</body>',
    `
    <div class="unit unit_arti" data-id="arti_42">
      <div class="unit-inner">
        <div data-template="xText">W ustawie skraca się termin zgłoszenia.</div>
      </div>
    </div>
  </body>`,
  )

  const articles = FileEliAmendmentClient.readEliAmendingArticles(
    mixed,
    ['DU/1994/414'],
    'Prawo budowlane',
    undefined,
  )

  expect(articles).toMatchObject([
    { article: '41', targetConfirmed: true },
    { article: '42', targetConfirmed: false },
  ])
  expect(articles[0]?.points[0]?.instruction).toBeUndefined()
})
