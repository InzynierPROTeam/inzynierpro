import { describe, expect, it } from '@effect/vitest'
import { Effect, Schema } from 'effect'

import { fixtureAssetId, richContentNodeFixtures } from './fixtures.js'
import { fromMarkdown } from './from-markdown.js'
import { type AnyRichContentNode, RichContent } from './rich-content.js'
import { toMarkdown } from './to-markdown.js'

const text = (value: string, ...marks: ReadonlyArray<string>) =>
  marks.length === 0
    ? { type: 'text', text: value }
    : { type: 'text', text: value, marks: marks.map(type => ({ type })) }

const paragraph = (...content: ReadonlyArray<AnyRichContentNode>) =>
  content.length === 0 ? { type: 'paragraph' } : { type: 'paragraph', content }

const item = (...content: ReadonlyArray<AnyRichContentNode>) => ({ type: 'listItem', content })

const bulletList = (...content: ReadonlyArray<AnyRichContentNode>) => ({
  type: 'bulletList',
  content,
})

const orderedList = (...content: ReadonlyArray<AnyRichContentNode>) => ({
  type: 'orderedList',
  content,
})

const orderedListFrom = (start: number, ...content: ReadonlyArray<AnyRichContentNode>) => ({
  type: 'orderedList',
  attrs: { start },
  content,
})

const quote = (...content: ReadonlyArray<AnyRichContentNode>) => ({ type: 'blockquote', content })

const cell = (type: string, ...content: ReadonlyArray<AnyRichContentNode>) => ({ type, content })

const row = (...content: ReadonlyArray<AnyRichContentNode>) => ({ type: 'tableRow', content })

const table = (...content: ReadonlyArray<AnyRichContentNode>) => ({ type: 'table', content })

const image = (alt: string, caption: string | null) => ({
  type: 'image',
  attrs: { assetId: fixtureAssetId, alt, caption },
})

const spanned = {
  type: 'tableHeader',
  attrs: { colspan: 2, rowspan: 1 },
  content: [paragraph(text('Scalony'))],
}

const content = (...blocks: ReadonlyArray<AnyRichContentNode>) =>
  Schema.decodeSync(RichContent)({ version: 1, doc: { type: 'doc', content: blocks } })

const defaultSpans = /,"attrs":\{"colspan":1,"rowspan":1\}|,"content":\[\]/g

const withoutDefaults = (node: AnyRichContentNode) =>
  Schema.decodeSync(Schema.fromJsonString(Schema.Json))(
    JSON.stringify(node).replace(defaultSpans, ''),
  )

const documents = {
  'text that looks like markdown': [
    paragraph(text('# nie nagłówek, *nie* _kursywa_ [nie](link) | <b> & &amp; `kod` ~x~ \\ !')),
    paragraph(text('1. nie lista')),
    paragraph(text('- nie punkt')),
    paragraph(text('+ 2 = 3')),
    paragraph(text('> nie cytat')),
    paragraph(text('=== i --- zostają')),
    paragraph(text('https://example.com/a_b_c oraz www.example.com i a@b.pl')),
  ],
  'edge whitespace and line breaks': [
    paragraph(text('  wcięty tekst  ')),
    paragraph(text('dwie\nlinie\ti tabulator')),
  ],
  'text that looks like entities': [
    paragraph(text('&#10; &#38;amp; &#x41;')),
    image('&#65; w alt', '&#66; w podpisie'),
  ],
  'empty paragraphs': [paragraph(), paragraph(text('a')), paragraph()],
  'adjacent and combined marks': [
    paragraph(
      text('gruby', 'bold'),
      text('pochyły', 'italic'),
      text(' oba ', 'bold', 'italic'),
      text('a.', 'bold'),
      text('dalej śród'),
      text('słowa', 'italic'),
      text('2', 'bold', 'superscript'),
      text('3', 'subscript'),
      text('(nawias)', 'italic'),
    ),
  ],
  'a heading of every level': [2, 3, 4].map(level => ({
    type: 'heading',
    attrs: { level },
    content: [text('Tytuł #')],
  })),
  'neighbouring lists of one kind': [
    bulletList(item(paragraph(text('a')))),
    bulletList(item(paragraph(text('b')))),
    orderedList(item(paragraph(text('c')))),
    orderedListFrom(7, item(paragraph(text('d')))),
    quote(paragraph(text('e'))),
    quote(paragraph(text('f'))),
  ],
  'nested blocks in list items and quotes': [
    orderedListFrom(
      9,
      item(paragraph(text('jeden')), bulletList(item(paragraph(text('w środku'))))),
      item(paragraph(text('dwa')), paragraph(text('drugi akapit'))),
      item(bulletList(item(paragraph(text('od listy'))))),
      item(paragraph()),
    ),
    quote(paragraph(text('a')), bulletList(item(quote(paragraph(text('b')))))),
  ],
  'a plain table with marks, pipes and an empty cell': [
    table(
      row(cell('tableHeader', paragraph(text('A | B'))), cell('tableHeader', paragraph())),
      row(cell('tableCell', paragraph(text('x', 'bold'))), cell('tableCell', paragraph())),
    ),
  ],
  'a table without a header row': [
    table(row(cell('tableCell', paragraph(text('1'))), cell('tableCell', paragraph(text('2'))))),
  ],
  'a table with spans, header columns and block content': [
    table(
      row(spanned),
      row(
        cell('tableHeader', paragraph(text('a')), bulletList(item(paragraph(text('b'))))),
        cell('tableCell', image('Rysunek', null), table(row(cell('tableCell', paragraph())))),
      ),
    ),
  ],
  'images with and without a caption': [
    image('Alt z "cudzysłowem" i [nawiasem]', 'Podpis: "A" \\ B & C'),
    image('Bez podpisu', null),
  ],
} satisfies Record<string, ReadonlyArray<AnyRichContentNode>>

describe('the round trip through Markdown', () => {
  it.effect.each(Object.entries(richContentNodeFixtures))('keeps the %s fixture', ([, fixture]) =>
    Effect.gen(function* () {
      const source = yield* Schema.decodeEffect(RichContent)(fixture)

      const parsed = yield* fromMarkdown(toMarkdown(source))

      expect(withoutDefaults(parsed.doc)).toEqual(withoutDefaults(source.doc))
    }),
  )

  it.effect.each(Object.entries(documents))('keeps %s', ([, blocks]) =>
    Effect.gen(function* () {
      const source = content(...blocks)

      const parsed = yield* fromMarkdown(toMarkdown(source))

      expect(withoutDefaults(parsed.doc)).toEqual(withoutDefaults(source.doc))
    }),
  )
})

describe('Markdown written by a client', () => {
  it.effect('reads the spellings the renderer does not produce', () =>
    Effect.gen(function* () {
      const parsed = yield* fromMarkdown(
        [
          'Pierwsza linia',
          'ciąg <b>dalszy</b> <em>i</em> __mocny__ &nbsp;tekst',
          '',
          '* punkt',
          '',
          '<table>',
          '<tbody>',
          '<tr><td>komórka <sup>2</sup></td></tr>',
          '</tbody>',
          '</table>',
        ].join('\n'),
      )

      expect(parsed.doc.content).toEqual([
        paragraph(
          text('Pierwsza linia ciąg '),
          text('dalszy', 'bold'),
          text(' '),
          text('i', 'italic'),
          text(' '),
          text('mocny', 'bold'),
          text(' \u00a0tekst'),
        ),
        bulletList(item(paragraph(text('punkt')))),
        table(row(cell('tableCell', paragraph(text('komórka '), text('2', 'superscript'))))),
      ])
    }),
  )

  it.effect.each([
    ['```\nkod\n```', 'code block'],
    ['to `kod`', 'inline code'],
    ['[link](https://example.com)', 'link'],
    ['<https://example.com>', 'link'],
    ['~~skreślone~~', 'strikethrough'],
    ['---', 'horizontal rule'],
    ['# Tytuł', 'heading level 1'],
    ['##### Tytuł', 'heading level 5'],
    ['a  \nb', 'line break'],
    ['- [ ] zadanie', 'task list'],
    ['<div>x</div>', 'HTML <div>'],
    ['<!-- note -->', 'HTML <comment>'],
    ['tekst\n<!-- note -->', 'HTML <comment>'],
    ['<sup>\nx</sup>', 'HTML <sup>'],
    ['a <span>x</span>', 'HTML <span>'],
    ['tekst ![x](asset:70000000-0000-7000-8000-000000000001)', 'image inside text'],
    ['![x](https://example.com/a.png)', 'image without an asset reference'],
    ['![x](asset:nope)', 'image without an asset reference'],
    ['![](asset:70000000-0000-7000-8000-000000000001)', 'image without alternative text'],
    ['[a]: https://example.com', 'link definition'],
    ['<table><tr><td>x</td></tr>', 'unclosed table'],
    ['<table>\n\ntekst\n\n</table>', 'table content outside a cell'],
    ['<td>x</td>', 'table cell outside a table'],
    ['', 'empty document'],
  ])('rejects %j naming the %s', ([markdown = '', element]) =>
    Effect.gen(function* () {
      const error = yield* Effect.flip(fromMarkdown(markdown))

      expect(error._tag).toBe('UnsupportedMarkdown')
      expect(error.elements).toContain(element)
    }),
  )

  it.effect('names every unsupported element once', () =>
    Effect.gen(function* () {
      const error = yield* Effect.flip(fromMarkdown('`a` i `b`\n\n---'))

      expect(error.elements).toEqual(['inline code', 'horizontal rule'])
    }),
  )
})
