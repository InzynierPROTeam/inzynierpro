import { renderJSONContentToString } from '@tiptap/static-renderer/json/html-string'
import { Schema } from 'effect'

import {
  type AnyRichContent,
  type AnyRichContentNode,
  boldMark,
  Image,
  italicMark,
  richContentNode,
  subscriptMark,
  superscriptMark,
} from './rich-content.js'

export const assetScheme = 'asset:'

const emptyParagraph = '<p></p>'
const delimiters = { [boldMark]: '**', [italicMark]: '*' }

const htmlTags = {
  [boldMark]: 'strong',
  [italicMark]: 'em',
  [superscriptMark]: 'sup',
  [subscriptMark]: 'sub',
}

const escapeText = (text: string) =>
  text
    .replace(/[\\`*_[\]<>~|&]|:(?=\/\/)|(?<=www)\.|(?<=[\w.+-])@/gi, '\\$&')
    .replace(/[\n\r\t]/g, character => `&#${character.charCodeAt(0)};`)

const keepEdgeSpaces = (line: string) =>
  line.replace(/^ +| +$/g, spaces => '&#32;'.repeat(spaces.length))

const escapeLineStart = (line: string) =>
  keepEdgeSpaces(line)
    .replace(/^([#+=-])/, '\\$1')
    .replace(/^(\d+)([.)])/, '$1\\$2')

const children = (node: AnyRichContentNode) => node.content ?? []

const hasMark = (node: AnyRichContentNode | undefined, types: ReadonlyArray<string>) =>
  node?.marks?.some(mark => types.includes(mark.type)) ?? false

const delimited = [boldMark, italicMark]
const scripts = [superscriptMark, subscriptMark]

const fitsDelimiters = (node: AnyRichContentNode, parent: AnyRichContentNode | undefined) => {
  const siblings = parent === undefined ? [] : children(parent)
  const index = siblings.indexOf(node)

  return (
    /^[\p{L}\p{N}](?:.*[\p{L}\p{N}])?$/u.test(node.text ?? '') &&
    !hasMark(node, scripts) &&
    !hasMark(siblings[index - 1], delimited) &&
    !hasMark(siblings[index + 1], delimited)
  )
}

const join = (blocks: ReadonlyArray<string>) => blocks.join('\n\n')

const prefixLines = (text: string, first: string, rest: string) =>
  text
    .split('\n')
    .map((line, index) => `${index === 0 ? first : rest}${line}`.trimEnd())
    .join('\n')

const precedingAlike = (node: AnyRichContentNode, parent: AnyRichContentNode | undefined) => {
  const siblings = parent === undefined ? [] : children(parent)
  let count = 0

  for (let index = siblings.indexOf(node) - 1; siblings[index]?.type === node.type; index -= 1) {
    count += 1
  }

  return count
}

const isPipeCell = (cell: AnyRichContentNode, type: string) =>
  cell.type === type &&
  (cell.attrs?.['colspan'] ?? 1) === 1 &&
  (cell.attrs?.['rowspan'] ?? 1) === 1 &&
  children(cell).length === 1 &&
  children(cell)[0]?.type === richContentNode.paragraph

const isPipeTable = (table: AnyRichContentNode) => {
  const [header, ...body] = children(table)
  const width = header === undefined ? 0 : children(header).length

  return (
    header !== undefined &&
    children(header).every(cell => isPipeCell(cell, richContentNode.tableHeader)) &&
    body.every(
      row =>
        children(row).length === width &&
        children(row).every(cell => isPipeCell(cell, richContentNode.tableCell)),
    )
  )
}

const isImage = Schema.is(Image)

const spanAttribute = (cell: AnyRichContentNode, name: string) => {
  const span = Number(cell.attrs?.[name] ?? 1)

  return span === 1 ? '' : ` ${name}="${span}"`
}

const escapeTitle = (title: string) =>
  title.split('&').map(escapeText).join('&amp;').replace(/"/g, '\\"')

const renderNode = renderJSONContentToString<{ type: string }, AnyRichContentNode>({
  nodeMapping: {
    doc: ({ node, renderElement }) =>
      join(children(node).map(content => String(renderElement({ content, parent: node })))),
    text: ({ node }) => escapeText(node.text ?? ''),
    paragraph: ({ node, renderElement }) => {
      const line = children(node)
        .map(content => String(renderElement({ content, parent: node })))
        .join('')

      return line === '' ? emptyParagraph : escapeLineStart(line)
    },
    heading: ({ node, renderElement }) => {
      const title = children(node)
        .map(content => String(renderElement({ content, parent: node })))
        .join('')

      const escaped = keepEdgeSpaces(title).replace(/(?<!&)#/g, '\\#')

      return `${'#'.repeat(Number(node.attrs?.['level']))} ${escaped}`.trimEnd()
    },
    image: ({ node }) => {
      if (!isImage(node)) {
        return ''
      }

      const { assetId, alt, caption } = node.attrs
      const title = caption === null ? '' : ` "${escapeTitle(caption)}"`

      return `![${escapeText(alt)}](${assetScheme}${assetId}${title})`
    },
    listItem: ({ node, renderElement }) =>
      join(children(node).map(content => String(renderElement({ content, parent: node })))),
    bulletList: ({ node, parent, renderElement }) => {
      const marker = precedingAlike(node, parent) % 2 === 0 ? '- ' : '* '

      return children(node)
        .map(content => prefixLines(String(renderElement({ content, parent: node })), marker, '  '))
        .join('\n')
    },
    orderedList: ({ node, parent, renderElement }) => {
      const delimiter = precedingAlike(node, parent) % 2 === 0 ? '.' : ')'
      const start = Number(node.attrs?.['start'] ?? 1)

      return children(node)
        .map((content, index) => {
          const marker = `${start + index}${delimiter} `

          return prefixLines(
            String(renderElement({ content, parent: node })),
            marker,
            ' '.repeat(marker.length),
          )
        })
        .join('\n')
    },
    blockquote: ({ node, renderElement }) =>
      prefixLines(
        join(children(node).map(content => String(renderElement({ content, parent: node })))),
        '> ',
        '> ',
      ),
    table: ({ node, renderElement }) => {
      const rows = children(node)

      const cellText = (cell: AnyRichContentNode) =>
        join(children(cell).map(content => String(renderElement({ content, parent: cell }))))

      if (isPipeTable(node)) {
        const lines = rows.map(row => {
          const cells = children(row).map(cell => {
            const line = cellText(cell)

            return line === emptyParagraph ? '' : line
          })

          return `| ${cells.join(' | ')} |`
        })

        const width = rows[0] === undefined ? 0 : children(rows[0]).length

        return [lines[0], `|${' --- |'.repeat(width)}`, ...lines.slice(1)].join('\n')
      }

      const htmlRows = rows.map(row => {
        const cells = children(row).map(cell => {
          const tag = cell.type === richContentNode.tableHeader ? 'th' : 'td'
          const span = `${spanAttribute(cell, 'colspan')}${spanAttribute(cell, 'rowspan')}`

          return `<${tag}${span}>\n\n${cellText(cell)}\n\n</${tag}>`
        })

        return `<tr>\n${cells.join('\n')}\n</tr>`
      })

      return `<table>\n${htmlRows.join('\n')}\n</table>`
    },
  },
  markMapping: Object.fromEntries(
    Object.entries(htmlTags).map(([type, tag]) => [
      type,
      ({ node, parent, children: marked }) => {
        const delimiter = type === boldMark || type === italicMark ? delimiters[type] : undefined

        return delimiter !== undefined && fitsDelimiters(node, parent)
          ? `${delimiter}${String(marked)}${delimiter}`
          : `<${tag}>${String(marked)}</${tag}>`
      },
    ]),
  ),
})

export const toMarkdown = (content: AnyRichContent): string =>
  String(renderNode({ content: content.doc }))
