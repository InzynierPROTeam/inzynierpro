import { headingLevels, richContentNode } from '@inzpro/rich-content/rich-content'
import { Extension } from '@tiptap/core'
import Blockquote from '@tiptap/extension-blockquote'
import Bold from '@tiptap/extension-bold'
import Document from '@tiptap/extension-document'
import Heading from '@tiptap/extension-heading'
import Italic from '@tiptap/extension-italic'
import { BulletList, ListItem, ListKeymap, OrderedList } from '@tiptap/extension-list'
import Paragraph from '@tiptap/extension-paragraph'
import Subscript from '@tiptap/extension-subscript'
import Superscript from '@tiptap/extension-superscript'
import { Table, TableCell, TableHeader, TableRow } from '@tiptap/extension-table'
import Text from '@tiptap/extension-text'
import { Dropcursor, Gapcursor, UndoRedo } from '@tiptap/extensions'
import type { Node as ProseMirrorNode } from '@tiptap/pm/model'
import { Plugin, type Transaction } from '@tiptap/pm/state'
import { TableMap } from '@tiptap/pm/tables'
import { Number as Num, Schema } from 'effect'

import { ImageNode } from './image.js'

const htmlHeadingLevels = [1, 2, 3, 4, 5, 6] as const

const SupportedHeading = Heading.extend({
  addAttributes: () => ({ level: { default: headingLevels[0], rendered: false } }),
  parseHTML: () =>
    htmlHeadingLevels.map(level => ({
      tag: `h${level}`,
      attrs: {
        level: Num.clamp(level, {
          minimum: headingLevels[0],
          maximum: headingLevels[headingLevels.length - 1] ?? headingLevels[0],
        }),
      },
    })),
}).configure({ levels: [...headingLevels] })

const SupportedOrderedList = OrderedList.extend({
  addAttributes: () => ({
    start: {
      default: 1,
      parseHTML: element => Number(element.getAttribute('start') ?? '1'),
    },
  }),
})

const spanAttributes = () => ({
  colspan: { default: 1 },
  rowspan: { default: 1 },
  colwidth: { default: null, rendered: false, parseHTML: () => null },
})

const isPositiveInteger = Schema.is(Schema.Int.check(Schema.isGreaterThan(0)))
const positiveIntegerAttributes = ['start', 'colspan', 'rowspan']

const repairNumbers = (repair: Transaction) =>
  repair.doc.descendants((node, position) => {
    for (const name of positiveIntegerAttributes) {
      const value: unknown = node.attrs[name]

      if (value !== undefined && !isPositiveInteger(value)) {
        repair.setNodeAttribute(position, name, 1)
      }
    }
  })

const findRowWithoutCells = (doc: ProseMirrorNode) => {
  let found: number | undefined

  doc.descendants((node, position) => {
    if (node.type.name === richContentNode.tableRow && node.childCount === 0) {
      found ??= position
    }
  })

  return found
}

const removeRow = (repair: Transaction, position: number) => {
  const $row = repair.doc.resolve(position)
  const table = $row.parent
  const tableStart = $row.start()
  const map = TableMap.get(table)

  if (map.width === 0) {
    repair.delete($row.before(), $row.after())

    return
  }

  const rowStart = $row.index() * map.width
  const spanningCells = new Set(map.map.slice(rowStart, rowStart + map.width))

  spanningCells.delete(0)

  for (const offset of spanningCells) {
    const attribute: unknown = table.nodeAt(offset)?.attrs['rowspan']
    const rowspan = isPositiveInteger(attribute) ? attribute : 1

    repair.setNodeAttribute(tableStart + offset, 'rowspan', Math.max(rowspan - 1, 1))
  }

  repair.delete(position, position + table.child($row.index()).nodeSize)
}

const SchemaRepairs = Extension.create({
  name: 'schemaRepairs',
  addProseMirrorPlugins: () => [
    new Plugin({
      appendTransaction: (transactions, _oldState, state) => {
        if (!transactions.some(transaction => transaction.docChanged)) {
          return null
        }

        const repair = state.tr

        repairNumbers(repair)

        let row = findRowWithoutCells(repair.doc)

        while (row !== undefined) {
          removeRow(repair, row)
          row = findRowWithoutCells(repair.doc)
        }

        return repair.docChanged ? repair : null
      },
    }),
  ],
})

export const richContentExtensions = [
  Document,
  Text,
  Paragraph,
  SupportedHeading,
  Bold,
  Italic,
  Superscript,
  Subscript,
  BulletList,
  SupportedOrderedList,
  ListItem.extend({ content: 'block+' }),
  ListKeymap,
  Blockquote,
  Table,
  TableRow,
  TableHeader.extend({ addAttributes: spanAttributes }),
  TableCell.extend({ addAttributes: spanAttributes }),
  ImageNode,
  SchemaRepairs,
  UndoRedo,
  Dropcursor,
  Gapcursor,
]
