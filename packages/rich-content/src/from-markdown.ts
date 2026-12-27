import { ContentAssetId } from '@inzpro/domain/modules/learning-content/content-asset'
import { Effect, Schema } from 'effect'
import { Marked, type MarkedToken, type Token } from 'marked'

import {
  type AnyRichContentNode,
  boldMark,
  headingLevels,
  italicMark,
  RichContent,
  richContentMarks,
  richContentNode,
  richContentVersion,
  subscriptMark,
  superscriptMark,
} from './rich-content.js'
import { assetScheme } from './to-markdown.js'

export class UnsupportedMarkdown extends Schema.TaggedError<
  UnsupportedMarkdown,
  { readonly brand: unique symbol }
>()('UnsupportedMarkdown', { elements: Schema.Array(Schema.String) }) {}

const marked = new Marked({ gfm: true })

const kind = {
  text: 'text',
  escape: 'escape',
  strong: 'strong',
  em: 'em',
  html: 'html',
  link: 'link',
  codespan: 'codespan',
  del: 'del',
  br: 'br',
  image: 'image',
  space: 'space',
  paragraph: 'paragraph',
  heading: 'heading',
  blockquote: 'blockquote',
  list: 'list',
  table: 'table',
  code: 'code',
  hr: 'hr',
  def: 'def',
} as const

const largestCodePoint = 0x10ffff
const hexadecimalRadix = 16
const decimalRadix = 10
const closingSlash = '/'
const paragraphTag = 'p'
const tableElement = 'table'
const rowElement = 'tr'
const headerElement = 'th'
const cellElements = ['td', headerElement]
const hexadecimalPrefix = 'x'

const htmlMarks = new Map<string, string>([
  ['strong', boldMark],
  ['b', boldMark],
  ['em', italicMark],
  ['i', italicMark],
  ['sup', superscriptMark],
  ['sub', subscriptMark],
])

const namedEntities = new Map<string, string>([
  ['amp', '&'],
  ['lt', '<'],
  ['gt', '>'],
  ['quot', '"'],
  ['apos', "'"],
  ['nbsp', '\u00a0'],
])

const htmlTag = /^<\s*(\/?)\s*([a-zA-Z][\w-]*)/
const tableTag = /<\s*(\/?)\s*(table|thead|tbody|tr|th|td|p)\b([^>]*)>/gi

const decodeEntities = (text: string) =>
  text.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (entity, name: string) => {
    if (name.startsWith('#')) {
      const hexadecimal = name[1]?.toLowerCase() === hexadecimalPrefix

      const code = Number.parseInt(
        name.slice(hexadecimal ? 2 : 1),
        hexadecimal ? hexadecimalRadix : decimalRadix,
      )

      return code <= largestCodePoint ? String.fromCodePoint(code) : entity
    }

    return namedEntities.get(name) ?? entity
  })

const unescapeText = (text: string) =>
  decodeEntities(
    text.replace(/\\([!-/:-@[-`{-~])/g, (_, character: string) => `&#${character.charCodeAt(0)};`),
  )

type TextNode = { type: string; text: string; marks?: Array<{ type: string }> }

type Container = { type: string; content: Array<AnyRichContentNode> }

const isKnown = (token: Token): token is MarkedToken => token.type !== ''

const isAssetId = Schema.is(ContentAssetId)

const withContent = <Node extends { readonly type: string }>(
  node: Node,
  content: ReadonlyArray<AnyRichContentNode>,
) => (content.length === 0 ? node : { ...node, content })

const paragraphOf = (content: ReadonlyArray<AnyRichContentNode>) =>
  withContent({ type: richContentNode.paragraph }, content)

const orEmptyParagraph = (content: Array<AnyRichContentNode>) =>
  content.length === 0 ? [paragraphOf([])] : content

const sameMarks = (left: TextNode, marks: ReadonlyArray<string>) =>
  (left.marks ?? []).map(mark => mark.type).join() === marks.join()

const makeParser = (unsupported: Set<string>) => {
  const inline = (
    tokens: ReadonlyArray<Token>,
    outerMarks: ReadonlyArray<string>,
    nodes: Array<TextNode> = [],
  ): Array<TextNode> => {
    let marks = outerMarks

    const append = (text: string) => {
      const last = nodes.at(-1)

      if (text === '') {
        return
      }

      if (last !== undefined && sameMarks(last, marks)) {
        last.text += text

        return
      }

      nodes.push(
        marks.length === 0
          ? { type: richContentNode.text, text }
          : { type: richContentNode.text, text, marks: marks.map(type => ({ type })) },
      )
    }

    const withMark = (mark: string) =>
      richContentMarks.filter(type => type === mark || marks.includes(type))

    for (const token of tokens) {
      if (!isKnown(token)) {
        continue
      }

      switch (token.type) {
        case kind.text:
          if (token.tokens === undefined) {
            append(decodeEntities(token.text.replace(/\n/g, ' ')))
          } else {
            inline(token.tokens, marks, nodes)
          }

          break
        case kind.escape:
          append(token.text)
          break
        case kind.strong:
          inline(token.tokens, withMark(boldMark), nodes)
          break
        case kind.em:
          inline(token.tokens, withMark(italicMark), nodes)
          break
        case kind.html: {
          const [, closing, name = 'comment'] = htmlTag.exec(token.raw) ?? []
          const mark = htmlMarks.get(name.toLowerCase())

          if (mark === undefined) {
            unsupported.add(`HTML <${name.toLowerCase()}>`)
          } else {
            marks = closing === closingSlash ? marks.filter(type => type !== mark) : withMark(mark)
          }

          break
        }

        case kind.link:
          if (token.raw.startsWith('[') || token.raw.startsWith('<')) {
            unsupported.add('link')
          } else {
            append(unescapeText(token.raw))
          }

          break
        case kind.codespan:
          unsupported.add('inline code')
          break
        case kind.del:
          unsupported.add('strikethrough')
          break
        case kind.br:
          unsupported.add('line break')
          break
        case kind.image:
          unsupported.add('image inside text')
          break
        default:
          unsupported.add(token.type)
      }
    }

    return nodes
  }

  const image = (href: string, alt: string, title: string | null): Array<AnyRichContentNode> => {
    const assetId = href.slice(assetScheme.length)

    if (!href.startsWith(assetScheme) || !isAssetId(assetId)) {
      unsupported.add('image without an asset reference')

      return []
    }

    if (alt === '') {
      unsupported.add('image without alternative text')

      return []
    }

    const caption = title === null || title === '' ? null : unescapeText(title)

    return [{ type: richContentNode.image, attrs: { assetId, alt: unescapeText(alt), caption } }]
  }

  const paragraph = (tokens: ReadonlyArray<Token>): Array<AnyRichContentNode> => {
    const images = tokens.filter(token => isKnown(token) && token.type === kind.image)

    const onlyImages =
      images.length > 0 &&
      tokens.every(token => token.type === kind.image || token.raw.trim() === '')

    if (!onlyImages) {
      return [paragraphOf(inline(tokens, []))]
    }

    return images.flatMap(token =>
      isKnown(token) && token.type === kind.image ? image(token.href, token.text, token.title) : [],
    )
  }

  const blocks = (tokens: ReadonlyArray<Token>): Array<AnyRichContentNode> => {
    const root: Container = { type: richContentNode.doc, content: [] }
    const open: Array<Container> = []

    const current = () => open.at(-1) ?? root

    const add = (nodes: ReadonlyArray<AnyRichContentNode>) => {
      const { type, content } = current()

      if (type === richContentNode.table || type === richContentNode.tableRow) {
        unsupported.add('table content outside a cell')

        return
      }

      content.push(...nodes)
    }

    const openNode = (type: string, parentType: string, attributes: string) => {
      const parent = current()

      const fits =
        parentType === richContentNode.doc
          ? parent.type !== richContentNode.table && parent.type !== richContentNode.tableRow
          : parent.type === parentType

      if (!fits) {
        unsupported.add(
          type === richContentNode.tableRow
            ? 'table row outside a table'
            : 'table cell outside a table',
        )

        return
      }

      const span = (name: string) =>
        Number(new RegExp(`${name}\\s*=\\s*["']?(\\d+)`, 'i').exec(attributes)?.[1] ?? 1)

      const attrs = { colspan: span('colspan'), rowspan: span('rowspan') }
      const node: Container = { type, content: [] }
      const isSpanned = attrs.colspan > 1 || attrs.rowspan > 1

      parent.content.push(isSpanned ? { ...node, attrs } : node)
      open.push(node)
    }

    const closeNode = (types: ReadonlyArray<string>) => {
      const node = current()

      if (!types.includes(node.type)) {
        return
      }

      if (types.includes(richContentNode.tableCell) && node.content.length === 0) {
        node.content.push(paragraphOf([]))
      }

      open.pop()
    }

    const html = (raw: string) => {
      let end = 0
      let paragraphStart: number | undefined

      const chunk = (to: number) => {
        const text = raw.slice(end, to).trim()

        if (text === '') {
          return
        }

        const tokens = marked.lexer(text)
        const name = htmlTag.exec(text)?.[2]?.toLowerCase()
        const isForeignTag = text.startsWith('<') && name !== undefined && !htmlMarks.has(name)

        const isOpaque = tokens.some(token => token.type === kind.html && token.raw.trim() === text)

        if (isForeignTag || isOpaque) {
          unsupported.add(`HTML <${name ?? 'comment'}>`)
        } else {
          add(blocks(tokens))
        }
      }

      for (const match of raw.matchAll(tableTag)) {
        const [tag, closing, name = '', attributes = ''] = match
        const element = name.toLowerCase()
        const isClosing = closing === closingSlash

        chunk(match.index)
        end = match.index + tag.length

        if (element === paragraphTag) {
          if (isClosing && paragraphStart === current().content.length) {
            add([paragraphOf([])])
          }

          paragraphStart = isClosing ? undefined : current().content.length
        } else if (element === tableElement) {
          if (isClosing) {
            closeNode([richContentNode.table])
          } else {
            openNode(richContentNode.table, richContentNode.doc, attributes)
          }
        } else if (element === rowElement) {
          if (isClosing) {
            closeNode([richContentNode.tableRow])
          } else {
            openNode(richContentNode.tableRow, richContentNode.table, attributes)
          }
        } else if (cellElements.includes(element)) {
          if (isClosing) {
            closeNode([richContentNode.tableCell, richContentNode.tableHeader])
          } else {
            const type =
              element === headerElement ? richContentNode.tableHeader : richContentNode.tableCell

            openNode(type, richContentNode.tableRow, attributes)
          }
        }
      }

      chunk(raw.length)
    }

    for (const token of tokens) {
      if (!isKnown(token)) {
        continue
      }

      switch (token.type) {
        case kind.space:
          break
        case kind.paragraph:
          add(paragraph(token.tokens))
          break
        case kind.text:
          add(paragraph(token.tokens ?? [token]))
          break
        case kind.heading:
          if (headingLevels.some(level => level === token.depth)) {
            const heading = { type: richContentNode.heading, attrs: { level: token.depth } }

            add([withContent(heading, inline(token.tokens, []))])
          } else {
            unsupported.add(`heading level ${token.depth}`)
          }

          break
        case kind.blockquote:
          add([
            {
              type: richContentNode.blockquote,
              content: orEmptyParagraph(blocks(token.tokens)),
            },
          ])
          break
        case kind.list: {
          if (token.items.some(item => item.task)) {
            unsupported.add('task list')
          }

          const content = token.items.map(item => ({
            type: richContentNode.listItem,
            content: orEmptyParagraph(blocks(item.tokens)),
          }))

          const start = token.start === '' ? 1 : token.start

          if (!token.ordered) {
            add([{ type: richContentNode.bulletList, content }])
          } else {
            const list = { type: richContentNode.orderedList, content }

            add([start === 1 ? list : { ...list, attrs: { start } }])
          }

          break
        }

        case kind.table:
          add([
            {
              type: richContentNode.table,
              content: [token.header, ...token.rows].map((row, index) => ({
                type: richContentNode.tableRow,
                content: row.map(cell => ({
                  type: index === 0 ? richContentNode.tableHeader : richContentNode.tableCell,
                  content: paragraph(cell.tokens),
                })),
              })),
            },
          ])
          break
        case kind.html:
          html(token.raw)
          break
        case kind.code:
          unsupported.add('code block')
          break
        case kind.hr:
          unsupported.add('horizontal rule')
          break
        case kind.def:
          unsupported.add('link definition')
          break
        default:
          unsupported.add(token.type)
      }
    }

    if (open.length > 0) {
      unsupported.add('unclosed table')
    }

    return root.content
  }

  return blocks
}

export const fromMarkdown = Effect.fnUntraced(function* (markdown: string) {
  const unsupported = new Set<string>()
  const content = makeParser(unsupported)(marked.lexer(markdown))

  if (content.length === 0 && unsupported.size === 0) {
    unsupported.add('empty document')
  }

  if (unsupported.size > 0) {
    return yield* new UnsupportedMarkdown({ elements: [...unsupported] })
  }

  return yield* Schema.decodeEffect(RichContent)({
    version: richContentVersion,
    doc: { type: richContentNode.doc, content },
  }).pipe(Effect.mapError(() => new UnsupportedMarkdown({ elements: ['invalid structure'] })))
})
