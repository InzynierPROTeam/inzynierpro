import type { Block, TableCell } from '@inzpro/rich-content/rich-content'
import {
  boldMark,
  italicMark,
  subscriptMark,
  superscriptMark,
  type Text,
} from '@inzpro/rich-content/rich-content'
import { Predicate } from 'effect'

export const plain = (text: string): Text => ({ type: 'text', text })

export const bold = (text: string): Text => ({ type: 'text', text, marks: [{ type: boldMark }] })

export const italic = (text: string): Text => ({
  type: 'text',
  text,
  marks: [{ type: italicMark }],
})

export const paragraph = (...content: ReadonlyArray<Text>): Block => ({
  type: 'paragraph',
  content,
})

export const heading = (value: string): Block => ({
  type: 'heading',
  attrs: { level: 3 },
  content: [plain(value)],
})

export const listItems = (items: ReadonlyArray<ReadonlyArray<Text>>) =>
  items.map(item => ({ type: 'listItem' as const, content: [paragraph(...item)] }))

export const bulletList = (...items: ReadonlyArray<ReadonlyArray<Text>>): Block => ({
  type: 'bulletList',
  content: listItems(items),
})

export const orderedList = (...items: ReadonlyArray<ReadonlyArray<Text>>): Block => ({
  type: 'orderedList',
  content: listItems(items),
})

export const cell = (type: TableCell['type'], value: string): TableCell => ({
  type,
  content: [paragraph(plain(value))],
})

export const table = (
  header: ReadonlyArray<string>,
  ...rows: ReadonlyArray<ReadonlyArray<string>>
): Block => ({
  type: 'table',
  content: [
    { type: 'tableRow', content: header.map(value => cell('tableHeader', value)) },
    ...rows.map(row => ({
      type: 'tableRow' as const,
      content: row.map(value => cell('tableCell', value)),
    })),
  ],
})

export const sup = (text: string): Text => ({
  type: 'text',
  text,
  marks: [{ type: superscriptMark }],
})

export const sub = (text: string): Text => ({
  type: 'text',
  text,
  marks: [{ type: subscriptMark }],
})

type InlinePart = string | Text

const inlineText = (part: InlinePart): Text => (Predicate.isString(part) ? plain(part) : part)

export const p = (...parts: ReadonlyArray<InlinePart>): Block => paragraph(...parts.map(inlineText))

type CellSpan = { readonly colspan?: number; readonly rowspan?: number }

const spannedCell =
  (type: TableCell['type']) =>
  (content: ReadonlyArray<InlinePart>, { colspan = 1, rowspan = 1 }: CellSpan = {}): TableCell => {
    const cell: TableCell = { type, content: [p(...content)] }

    return colspan > 1 || rowspan > 1 ? { ...cell, attrs: { colspan, rowspan } } : cell
  }

export const th = spannedCell('tableHeader')

export const td = spannedCell('tableCell')

export const tableOf = (...rows: ReadonlyArray<ReadonlyArray<TableCell>>): Block => ({
  type: 'table',
  content: rows.map(content => ({ type: 'tableRow' as const, content })),
})
