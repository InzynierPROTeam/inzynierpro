import { RichContent, richContentVersion } from '@inzpro/rich-content/rich-content'
import type { Editor, JSONContent } from '@tiptap/core'
import { EditorContent, useEditor } from '@tiptap/react'
import { Schema } from 'effect'
import * as React from 'react'
import { cx } from 'tailwind-variants'
import { RichText } from '~ui/components/rich-text.js'

import {
  type RichTextEditorAsset,
  RichTextEditorContext,
  type RichTextEditorLabels,
  useRichTextEditor,
} from './context.js'
import { richContentExtensions } from './extensions.js'

const decodeRichContent = Schema.decodeUnknownSync(RichContent)

const toRichContent = (editor: Editor) =>
  decodeRichContent({ version: richContentVersion, doc: editor.getJSON() })

const toDocumentJson = (content: RichContent): JSONContent =>
  Schema.decodeSync(Schema.fromJsonString(Schema.Record(Schema.String, Schema.MutableJson)))(
    JSON.stringify(content.doc),
  )

type RichTextEditorProps = Omit<React.ComponentProps<'div'>, 'onChange'> & {
  value: RichContent
  onValueChange: (value: RichContent) => void
  labels: RichTextEditorLabels
  assets?: ReadonlyArray<RichTextEditorAsset>
  disabled?: boolean
}

export function RichTextEditor({
  value,
  onValueChange,
  labels,
  assets = [],
  disabled = false,
  className,
  children,
  ...props
}: RichTextEditorProps) {
  const [addedAssets, setAddedAssets] = React.useState<ReadonlyArray<RichTextEditorAsset>>([])

  const editor = useEditor({
    extensions: richContentExtensions,
    content: toDocumentJson(value),
    editable: !disabled,
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class: 'typeset typeset-docs min-h-40 px-4 py-3 outline-none [&_.selectedCell]:bg-muted',
        role: 'textbox',
        'aria-multiline': 'true',
        'aria-label': labels.content,
      },
      handleDrop: (_view, event) => (event.dataTransfer?.files.length ?? 0) > 0,
      transformPastedHTML: html => html.replace(/<br\b[^>]*>/gi, ' '),
    },
    onUpdate: ({ editor }) => onValueChange(toRichContent(editor)),
  })

  React.useEffect(() => {
    editor?.setEditable(!disabled, false)
  }, [editor, disabled])

  React.useEffect(() => {
    if (editor === null) {
      return
    }

    const next = editor.schema.nodeFromJSON(value.doc)

    if (!editor.state.doc.eq(next)) {
      editor
        .chain()
        .setMeta('addToHistory', false)
        .setContent(toDocumentJson(value), { emitUpdate: false })
        .run()
    }
  }, [editor, value])

  return (
    <div
      data-slot="rich-text-editor"
      className={cx('flex min-w-0 flex-col', className)}
      {...props}
    >
      {editor !== null && (
        <RichTextEditorContext
          value={{
            editor,
            value,
            labels,
            disabled,
            assets: [...assets, ...addedAssets],
            addAsset: asset => setAddedAssets(current => [...current, asset]),
          }}
        >
          {children}
        </RichTextEditorContext>
      )}
    </div>
  )
}

export function RichTextEditorContent({ className, ...props }: React.ComponentProps<'div'>) {
  const { editor } = useRichTextEditor()

  return (
    <EditorContent
      editor={editor}
      className={cx(
        'bg-card focus-within:border-ring focus-within:ring-ring/30 overflow-x-auto rounded-2xl border focus-within:ring-3',
        className,
      )}
      {...props}
    />
  )
}

export function RichTextEditorPreview() {
  const { value, assets } = useRichTextEditor()

  return (
    <RichText
      content={value}
      assets={assets}
    />
  )
}
