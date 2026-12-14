import { headingLevels } from '@inzpro/rich-content/rich-content'
import { useEditorState } from '@tiptap/react'
import {
  Bold,
  Heading2,
  Heading3,
  Heading4,
  Italic,
  List,
  ListOrdered,
  type LucideIcon,
  Pilcrow,
  Redo2,
  Subscript,
  Superscript,
  Table,
  TextQuote,
  Undo2,
} from 'lucide-react'
import type * as React from 'react'
import { cx } from 'tailwind-variants'
import { Button, type ButtonProps } from '~ui/components/button.js'

import { useRichTextEditor } from './context.js'

export function RichTextEditorToolbar({ className, ...props }: React.ComponentProps<'div'>) {
  const { labels } = useRichTextEditor()

  return (
    <div
      role="toolbar"
      aria-label={labels.toolbar}
      className={cx('flex flex-wrap items-center gap-x-3 gap-y-1 pb-2', className)}
      {...props}
    />
  )
}

export function RichTextEditorToolbarGroup({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      role="group"
      className={cx('flex flex-wrap items-center gap-0.5', className)}
      {...props}
    />
  )
}

type RichTextEditorIconButtonProps = ButtonProps & {
  label: string
  icon: LucideIcon
}

export function RichTextEditorIconButton({
  label,
  icon: Icon,
  disabled,
  ...props
}: RichTextEditorIconButtonProps) {
  const editorContext = useRichTextEditor()

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-md"
      className="aria-pressed:bg-muted aria-pressed:text-primary"
      aria-label={label}
      title={label}
      disabled={editorContext.disabled || disabled}
      {...props}
    >
      <Icon aria-hidden />
    </Button>
  )
}

export function RichTextEditorHistory() {
  const { editor, labels } = useRichTextEditor()

  const can = useEditorState({
    editor,
    selector: ({ editor }) => ({ undo: editor.can().undo(), redo: editor.can().redo() }),
  })

  return (
    <RichTextEditorToolbarGroup>
      <RichTextEditorIconButton
        label={labels.undo}
        icon={Undo2}
        disabled={!can.undo}
        onClick={() => editor.chain().focus().undo().run()}
      />
      <RichTextEditorIconButton
        label={labels.redo}
        icon={Redo2}
        disabled={!can.redo}
        onClick={() => editor.chain().focus().redo().run()}
      />
    </RichTextEditorToolbarGroup>
  )
}

const marks = [
  { name: 'bold', icon: Bold },
  { name: 'italic', icon: Italic },
  { name: 'superscript', icon: Superscript },
  { name: 'subscript', icon: Subscript },
] as const

export function RichTextEditorMarks() {
  const { editor, labels } = useRichTextEditor()

  const active = useEditorState({
    editor,
    selector: ({ editor }) =>
      Object.fromEntries(marks.map(({ name }) => [name, editor.isActive(name)])),
  })

  return (
    <RichTextEditorToolbarGroup>
      {marks.map(({ name, icon }) => (
        <RichTextEditorIconButton
          key={name}
          label={labels[name]}
          icon={icon}
          aria-pressed={active[name]}
          onClick={() => editor.chain().focus().toggleMark(name).run()}
        />
      ))}
    </RichTextEditorToolbarGroup>
  )
}

const headingIcons = { 2: Heading2, 3: Heading3, 4: Heading4 } as const

export function RichTextEditorBlocks() {
  const { editor, labels } = useRichTextEditor()

  const active = useEditorState({
    editor,
    selector: ({ editor }) => ({
      paragraph: editor.isActive('paragraph'),
      heading: headingLevels.find(level => editor.isActive('heading', { level })),
      bulletList: editor.isActive('bulletList'),
      orderedList: editor.isActive('orderedList'),
      blockquote: editor.isActive('blockquote'),
    }),
  })

  return (
    <RichTextEditorToolbarGroup>
      <RichTextEditorIconButton
        label={labels.paragraph}
        icon={Pilcrow}
        aria-pressed={active.paragraph}
        onClick={() => editor.chain().focus().setNode('paragraph').run()}
      />
      {headingLevels.map(level => (
        <RichTextEditorIconButton
          key={level}
          label={labels.heading(level)}
          icon={headingIcons[level]}
          aria-pressed={active.heading === level}
          onClick={() => editor.chain().focus().toggleNode('heading', 'paragraph', { level }).run()}
        />
      ))}
      <RichTextEditorIconButton
        label={labels.bulletList}
        icon={List}
        aria-pressed={active.bulletList}
        onClick={() => editor.chain().focus().toggleBulletList().run()}
      />
      <RichTextEditorIconButton
        label={labels.orderedList}
        icon={ListOrdered}
        aria-pressed={active.orderedList}
        onClick={() => editor.chain().focus().toggleOrderedList().run()}
      />
      <RichTextEditorIconButton
        label={labels.blockquote}
        icon={TextQuote}
        aria-pressed={active.blockquote}
        onClick={() => editor.chain().focus().toggleWrap('blockquote').run()}
      />
    </RichTextEditorToolbarGroup>
  )
}

const tableActions = [
  { label: 'addRow', command: 'addRowAfter' },
  { label: 'addColumn', command: 'addColumnAfter' },
  { label: 'deleteRow', command: 'deleteRow' },
  { label: 'deleteColumn', command: 'deleteColumn' },
  { label: 'toggleHeaderRow', command: 'toggleHeaderRow' },
  { label: 'deleteTable', command: 'deleteTable' },
] as const

const newTableSize = { rows: 3, cols: 3, withHeaderRow: true }

export function RichTextEditorTableControls() {
  const { editor, labels, disabled } = useRichTextEditor()

  const isInTable = useEditorState({
    editor,
    selector: ({ editor }) => editor.isActive('table'),
  })

  return (
    <RichTextEditorToolbarGroup>
      <RichTextEditorIconButton
        label={labels.insertTable}
        icon={Table}
        disabled={isInTable}
        onClick={() => editor.chain().focus().insertTable(newTableSize).run()}
      />
      {isInTable &&
        tableActions.map(({ label, command }) => (
          <Button
            key={command}
            type="button"
            variant="outline"
            size="xs"
            disabled={disabled}
            onClick={() => editor.chain().focus()[command]().run()}
          >
            {labels[label]}
          </Button>
        ))}
    </RichTextEditorToolbarGroup>
  )
}
