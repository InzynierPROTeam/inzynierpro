import { ContentAssetId } from '@inzpro/domain/modules/learning-content/content-asset'
import { type Brand, Schema } from 'effect'

export const richContentVersion = 1

export const boldMark = 'bold'
export const italicMark = 'italic'
export const superscriptMark = 'superscript'
export const subscriptMark = 'subscript'
export const richContentMarks = [boldMark, italicMark, superscriptMark, subscriptMark] as const

export const headingLevels = [2, 3, 4] as const

export const richContentNode = {
  doc: 'doc',
  text: 'text',
  paragraph: 'paragraph',
  heading: 'heading',
  image: 'image',
  listItem: 'listItem',
  bulletList: 'bulletList',
  orderedList: 'orderedList',
  blockquote: 'blockquote',
  table: 'table',
  tableRow: 'tableRow',
  tableHeader: 'tableHeader',
  tableCell: 'tableCell',
} as const

const Mark = Schema.Struct({ type: Schema.Literals(richContentMarks) })

export const Text = Schema.Struct({
  type: Schema.Literal(richContentNode.text),
  text: Schema.NonEmptyString,
  marks: Schema.optionalKey(Schema.Array(Mark)),
})

export type Text = typeof Text.Type

const Inline = Schema.optionalKey(Schema.Array(Text))

export const Paragraph = Schema.Struct({
  type: Schema.Literal(richContentNode.paragraph),
  content: Inline,
})

export type Paragraph = typeof Paragraph.Type

export const Heading = Schema.Struct({
  type: Schema.Literal(richContentNode.heading),
  attrs: Schema.Struct({ level: Schema.Literals(headingLevels) }),
  content: Inline,
})

export type Heading = typeof Heading.Type

export const Image = Schema.Struct({
  type: Schema.Literal(richContentNode.image),
  attrs: Schema.Struct({
    assetId: ContentAssetId,
    alt: Schema.NonEmptyString,
    caption: Schema.NullOr(Schema.NonEmptyString),
  }),
})

export type Image = typeof Image.Type

type BlockNode = { readonly type: string }

const nonEmpty = <S extends Schema.Top>(item: S) => Schema.Array(item).check(Schema.isMinLength(1))

const Blocks = nonEmpty(Schema.suspend((): Schema.Codec<BlockNode> => Block))

const ListItem = Schema.Struct({ type: Schema.Literal(richContentNode.listItem), content: Blocks })

const BulletList = Schema.Struct({
  type: Schema.Literal(richContentNode.bulletList),
  content: nonEmpty(ListItem),
})

const PositiveInt = Schema.Int.check(Schema.isGreaterThan(0))

const OrderedList = Schema.Struct({
  type: Schema.Literal(richContentNode.orderedList),
  attrs: Schema.optionalKey(Schema.Struct({ start: PositiveInt })),
  content: nonEmpty(ListItem),
})

const Blockquote = Schema.Struct({
  type: Schema.Literal(richContentNode.blockquote),
  content: Blocks,
})

const TableCell = Schema.Struct({
  type: Schema.Literals([richContentNode.tableCell, richContentNode.tableHeader]),
  attrs: Schema.optionalKey(Schema.Struct({ colspan: PositiveInt, rowspan: PositiveInt })),
  content: Blocks,
})

const TableRow = Schema.Struct({
  type: Schema.Literal(richContentNode.tableRow),
  content: nonEmpty(TableCell),
})

const Table = Schema.Struct({
  type: Schema.Literal(richContentNode.table),
  content: nonEmpty(TableRow),
})

const Block: Schema.Codec<BlockNode> = Schema.Union([
  Paragraph,
  Heading,
  Image,
  BulletList,
  OrderedList,
  Blockquote,
  Table,
])

type RichContentDocument = {
  readonly version: typeof richContentVersion
  readonly doc: { readonly type: 'doc'; readonly content: ReadonlyArray<BlockNode> }
}

export type RichContent = RichContentDocument & Brand.Brand<'RichContent'>

export const RichContent: Schema.Codec<RichContent, RichContentDocument> = Schema.Struct({
  version: Schema.Literal(richContentVersion),
  doc: Schema.Struct({ type: Schema.Literal(richContentNode.doc), content: Blocks }),
}).pipe(Schema.brand('RichContent'))

export const paragraphs = (text: string): RichContent =>
  Schema.decodeSync(RichContent)({
    version: richContentVersion,
    doc: {
      type: 'doc',
      content: text
        .split(/\n\s*\n/)
        .map(paragraph => paragraph.trim())
        .filter(paragraph => paragraph.length > 0)
        .map(paragraph => ({ type: 'paragraph', content: [{ type: 'text', text: paragraph }] })),
    },
  })

export interface AnyRichContentNode {
  readonly type: string
  readonly attrs?: { readonly [name: string]: Schema.Json }
  readonly content?: ReadonlyArray<AnyRichContentNode>
  readonly text?: string
  readonly marks?: ReadonlyArray<{ readonly type: string }>
}

export const AnyRichContentNode: Schema.Codec<AnyRichContentNode> = Schema.Struct({
  type: Schema.String,
  attrs: Schema.optionalKey(Schema.Record(Schema.String, Schema.Json)),
  content: Schema.optionalKey(Schema.Array(Schema.suspend(() => AnyRichContentNode))),
  text: Schema.optionalKey(Schema.String),
  marks: Schema.optionalKey(Schema.Array(Schema.Struct({ type: Schema.String }))),
})

export const AnyRichContent = Schema.Struct({ version: Schema.Int, doc: AnyRichContentNode })

export type AnyRichContent = typeof AnyRichContent.Type

const isImageNode = Schema.is(Image)

export const imageAssetIds = (content: AnyRichContent): ReadonlyArray<ContentAssetId> => {
  const ids = new Set<ContentAssetId>()

  const visit = (node: AnyRichContentNode) => {
    if (isImageNode(node)) {
      ids.add(node.attrs.assetId)
    }

    node.content?.forEach(visit)
  }

  visit(content.doc)

  return [...ids]
}

export const plainText = (content: AnyRichContent): string => {
  const blocks: Array<string> = []

  const inlineText = (node: AnyRichContentNode): string =>
    node.text ?? (node.content ?? []).map(inlineText).join('')

  const visit = (node: AnyRichContentNode) => {
    if (node.type === richContentNode.paragraph || node.type === richContentNode.heading) {
      const text = inlineText(node).trim()

      if (text.length > 0) {
        blocks.push(text)
      }

      return
    }

    node.content?.forEach(visit)
  }

  visit(content.doc)

  return blocks.join(' ')
}

export const hasRichContent = (content: AnyRichContent): boolean =>
  plainText(content).trim().length > 0 || imageAssetIds(content).length > 0
