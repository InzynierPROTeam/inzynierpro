import {
  type AnyRichContentNode,
  type Text,
  boldMark,
  italicMark,
  subscriptMark,
  superscriptMark,
  richContentNode,
} from '@inzpro/rich-content/rich-content'

const isElement = (node: Node): node is Element => node.nodeType === node.ELEMENT_NODE

const tableTag = 'TABLE'

const isTable = (node: Element): node is HTMLTableElement => node.tagName === tableTag

type InlineMark = NonNullable<Text['marks']>[number]

const marks = new Map<string, InlineMark['type']>([
  ['B', boldMark],
  ['STRONG', boldMark],
  ['I', italicMark],
  ['EM', italicMark],
  ['SUB', subscriptMark],
  ['SUP', superscriptMark],
] as const)

const breakTag = 'BR'

const space = (text: string) => text.replace(/\s+/gu, ' ')

const inline = (node: Node, active: ReadonlyArray<InlineMark> = []): ReadonlyArray<Text> => {
  if (node.nodeType === node.TEXT_NODE) {
    const text = space(node.textContent ?? '')

    return text
      ? [{ type: richContentNode.text, text, ...(active.length > 0 && { marks: active }) }]
      : []
  }

  if (isElement(node)) {
    if (node.tagName === breakTag) {
      return [{ type: richContentNode.text, text: '\n' }]
    }

    const mark = marks.get(node.tagName)

    const next =
      mark === undefined || active.some(({ type }) => type === mark)
        ? active
        : [...active, { type: mark }]

    return Array.from(node.childNodes).flatMap(child => inline(child, next))
  }

  return []
}

export const paragraph = (node: Element): ReadonlyArray<AnyRichContentNode> => {
  const content = [...inline(node)]

  while (content[0]?.text.trim() === '') {
    content.shift()
  }

  while (content.at(-1)?.text.trim() === '') {
    content.pop()
  }

  if (content.length === 0) {
    return []
  }

  const trimmed = content.map((leaf, index) => {
    const leading = index === 0 ? leaf.text.trimStart() : leaf.text

    return { ...leaf, text: index === content.length - 1 ? leading.trimEnd() : leading }
  })

  return [{ type: richContentNode.paragraph, content: trimmed }]
}

export const printedText = (node: Element | null) => space(node?.textContent ?? '').trim()

const quoteBlocks = (node: Element): ReadonlyArray<AnyRichContentNode> => {
  if (node.matches('h3, [data-template="xText"], .qmark-opn, .qmark-cls, .trailer')) {
    return paragraph(node)
  }

  return Array.from(node.children).flatMap(quoteBlocks)
}

const table = (element: HTMLTableElement): ReadonlyArray<AnyRichContentNode> => {
  const nested = Array.from(element.querySelectorAll<HTMLTableElement>('table')).filter(
    child => child.parentElement?.closest('table') === element,
  )

  if (nested.length > 0) {
    return nested.flatMap(table)
  }

  const content = Array.from(element.rows)
    .map(row => ({
      type: richContentNode.tableRow,
      content: Array.from(row.cells).map(cell => {
        const blocks = paragraph(cell)

        return {
          type: row.matches('thead tr') ? richContentNode.tableHeader : richContentNode.tableCell,
          attrs: { colspan: cell.colSpan, rowspan: cell.rowSpan || 1 },
          content: blocks.length > 0 ? blocks : [{ type: richContentNode.paragraph }],
        }
      }),
    }))
    .filter(row => row.content.length > 0)

  return content.length > 0 ? [{ type: richContentNode.table, content }] : []
}

export const contentBlocks = (node: Element): ReadonlyArray<AnyRichContentNode> => {
  if (node.matches('.cite-box')) {
    const content = quoteBlocks(node)

    return content.length > 0 ? [{ type: richContentNode.blockquote, content }] : []
  }

  if (isTable(node)) {
    return table(node)
  }

  if (node.matches('ul, ol')) {
    const content = Array.from(node.children)
      .filter(item => item.matches('li'))
      .map(item => {
        const blocks = Array.from(item.children).flatMap(contentBlocks)

        return {
          type: richContentNode.listItem,
          content: blocks.length > 0 ? blocks : paragraph(item),
        }
      })
      .filter(item => item.content.length > 0)

    return content.length > 0
      ? [
          {
            type: node.matches('ol') ? richContentNode.orderedList : richContentNode.bulletList,
            content,
          },
        ]
      : []
  }

  if (node.matches('[data-template="xText"], p')) {
    return paragraph(node)
  }

  return Array.from(node.children).flatMap(contentBlocks)
}
