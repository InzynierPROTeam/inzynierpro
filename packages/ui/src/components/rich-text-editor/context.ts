import type { RichContent } from '@inzpro/rich-content/rich-content'
import type { Editor } from '@tiptap/core'
import * as React from 'react'

export type RichTextEditorAsset = { readonly id: string; readonly url: string | null }

export type RichTextEditorLabels = {
  readonly content: string
  readonly toolbar: string
  readonly undo: string
  readonly redo: string
  readonly bold: string
  readonly italic: string
  readonly superscript: string
  readonly subscript: string
  readonly paragraph: string
  readonly heading: (level: number) => string
  readonly bulletList: string
  readonly orderedList: string
  readonly blockquote: string
  readonly insertTable: string
  readonly addRow: string
  readonly addColumn: string
  readonly deleteRow: string
  readonly deleteColumn: string
  readonly toggleHeaderRow: string
  readonly deleteTable: string
  readonly insertImage: string
  readonly editImage: string
  readonly removeImage: string
  readonly imageFile: string
  readonly imageAlt: string
  readonly imageCaption: string
  readonly imageAltRequired: string
  readonly imageFileRequired: string
  readonly imageTooLarge: string
  readonly imageUploaded: string
  readonly imageUploadFailed: string
  readonly uploading: string
  readonly insert: string
  readonly save: string
  readonly cancel: string
  readonly close: string
}

type RichTextEditorContextValue = {
  readonly editor: Editor
  readonly value: RichContent
  readonly labels: RichTextEditorLabels
  readonly assets: ReadonlyArray<RichTextEditorAsset>
  readonly addAsset: (asset: RichTextEditorAsset) => void
  readonly disabled: boolean
}

export const RichTextEditorContext = React.createContext<RichTextEditorContextValue | null>(null)

export const useRichTextEditor = () => {
  const context = React.use(RichTextEditorContext)

  if (context === null) {
    throw new Error('RichTextEditor parts must be used within a RichTextEditor.')
  }

  return context
}
