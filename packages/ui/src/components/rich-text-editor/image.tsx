import {
  ContentAssetId,
  imageMediaTypes,
  maxImageUploadSize,
} from '@inzpro/domain/modules/learning-content/content-asset'
import { Image, richContentVersion } from '@inzpro/rich-content/rich-content'
import { revalidateLogic, useForm } from '@tanstack/react-form'
import { type Editor, Node } from '@tiptap/core'
import { NodeSelection, TextSelection, type Transaction } from '@tiptap/pm/state'
import { type NodeViewProps, NodeViewWrapper, ReactNodeViewRenderer } from '@tiptap/react'
import { Option, Schema } from 'effect'
import { ImagePlus, Pencil, Trash2 } from 'lucide-react'
import * as React from 'react'
import { cx } from 'tailwind-variants'
import { Button } from '~ui/components/button.js'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '~ui/components/dialog.js'
import { Field, FieldError, FieldGroup, FieldLabel } from '~ui/components/field.js'
import { Input } from '~ui/components/input.js'
import { RichText } from '~ui/components/rich-text.js'
import { toast } from '~ui/components/toast.js'

import {
  type RichTextEditorAsset,
  type RichTextEditorLabels,
  useRichTextEditor,
} from './context.js'
import { RichTextEditorIconButton } from './toolbar.js'

const decodeImageAttributes = Schema.decodeUnknownOption(Image.fields.attrs)

type ImageDraft = { file: File | undefined; alt: string; caption: string }

const chosenFile = Schema.UndefinedOr(Schema.instanceOf(File))

const imageTextFields = (labels: RichTextEditorLabels) => ({
  alt: Schema.String.check(
    Schema.makeFilter(alt => alt.trim().length > 0, { message: labels.imageAltRequired }),
  ),
  caption: Schema.String,
})

const newImageDraft = (labels: RichTextEditorLabels) =>
  Schema.Struct({
    file: chosenFile.check(
      Schema.makeFilter(file => file !== undefined, { message: labels.imageFileRequired }),
      Schema.makeFilter(file => file === undefined || file.size <= maxImageUploadSize, {
        message: labels.imageTooLarge,
      }),
    ),
    ...imageTextFields(labels),
  })

const describedImageDraft = (labels: RichTextEditorLabels) =>
  Schema.Struct({ file: chosenFile, ...imageTextFields(labels) })

const imageTexts = ({ alt, caption }: ImageDraft) => ({
  alt: alt.trim(),
  caption: caption.trim() || null,
})

const useImageForm = (
  defaultValues: ImageDraft,
  draft: Schema.Codec<ImageDraft, ImageDraft>,
  onSubmit: (value: ImageDraft) => void | Promise<void>,
) =>
  useForm({
    defaultValues,
    validationLogic: revalidateLogic(),
    validators: { onDynamic: Schema.toStandardSchemaV1(draft) },
    onSubmit: ({ value }) => onSubmit(value),
  })

type ImageDialogProps = {
  title: string
  submitLabel: string
  form: ReturnType<typeof useImageForm>
  open: boolean
  onOpenChange: (open: boolean) => void
  children?: React.ReactNode
}

function ImageDialog({ title, submitLabel, form, open, onOpenChange, children }: ImageDialogProps) {
  const { labels } = useRichTextEditor()

  const changeOpen = (next: boolean) => {
    if (!form.state.isSubmitting) {
      onOpenChange(next)
    }
  }

  const submit = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    event.stopPropagation()

    void form.handleSubmit()
  }

  return (
    <Dialog
      container={document.body}
      open={open}
      onOpenChange={changeOpen}
    >
      <DialogContent closeLabel={labels.close}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <form
          noValidate
          onSubmit={submit}
        >
          <FieldGroup>
            {children}
            <form.Field name="alt">
              {field => {
                const isInvalid = !field.state.meta.isValid

                const changeAlt = (event: React.ChangeEvent<HTMLInputElement>) =>
                  field.handleChange(event.target.value)

                return (
                  <Field data-invalid={isInvalid}>
                    <FieldLabel htmlFor={field.name}>{labels.imageAlt}</FieldLabel>
                    <Input
                      id={field.name}
                      name={field.name}
                      value={field.state.value}
                      onChange={changeAlt}
                      aria-invalid={isInvalid}
                    />
                    {isInvalid && <FieldError>{field.state.meta.errors[0]?.message}</FieldError>}
                  </Field>
                )
              }}
            </form.Field>
            <form.Field name="caption">
              {field => {
                const changeCaption = (event: React.ChangeEvent<HTMLInputElement>) =>
                  field.handleChange(event.target.value)

                return (
                  <Field>
                    <FieldLabel htmlFor={field.name}>{labels.imageCaption}</FieldLabel>
                    <Input
                      id={field.name}
                      name={field.name}
                      value={field.state.value}
                      onChange={changeCaption}
                    />
                  </Field>
                )
              }}
            </form.Field>
            <form.Subscribe selector={state => state.isSubmitting}>
              {isSubmitting => (
                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isSubmitting}
                    onClick={() => changeOpen(false)}
                  >
                    {labels.cancel}
                  </Button>
                  <Button
                    type="submit"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? labels.uploading : submitLabel}
                  </Button>
                </DialogFooter>
              )}
            </form.Subscribe>
          </FieldGroup>
        </form>
      </DialogContent>
    </Dialog>
  )
}

const continueBelowImage = (transaction: Transaction) => {
  if (!(transaction.selection instanceof NodeSelection)) {
    return
  }

  const after = transaction.selection.to

  if (!transaction.doc.resolve(after).nodeAfter?.isTextblock) {
    transaction.insert(after, transaction.doc.type.schema.node('paragraph'))
  }

  transaction.setSelection(TextSelection.create(transaction.doc, after + 1))
}

const insertImageNode = (editor: Editor, attrs: typeof Image.Type.attrs) => {
  const { selection } = editor.state

  editor
    .chain()
    .focus()
    .insertContentAt(
      selection instanceof NodeSelection
        ? selection.to
        : { from: selection.from, to: selection.to },
      { type: 'image', attrs },
    )
    .command(({ tr }) => {
      continueBelowImage(tr)

      return true
    })
    .run()
}

type RichTextEditorImageButtonProps = {
  onUpload: (file: File) => Promise<RichTextEditorAsset>
}

export function RichTextEditorImageButton({ onUpload }: RichTextEditorImageButtonProps) {
  const { editor, labels, addAsset } = useRichTextEditor()
  const [open, setOpen] = React.useState(false)

  const insertImage = async (draft: ImageDraft) => {
    if (draft.file === undefined) {
      return
    }

    const upload = toast.promise(onUpload(draft.file), {
      loading: { title: labels.uploading },
      success: { title: labels.imageUploaded },
      error: { title: labels.imageUploadFailed },
    })

    const asset = await upload.then(Option.some, () => Option.none())

    if (Option.isNone(asset)) {
      return
    }

    addAsset(asset.value)
    insertImageNode(editor, {
      assetId: ContentAssetId.make(asset.value.id),
      ...imageTexts(draft),
    })
    setOpen(false)
  }

  const form = useImageForm(
    { file: undefined, alt: '', caption: '' },
    newImageDraft(labels),
    insertImage,
  )

  const openDialog = () => {
    form.reset()
    setOpen(true)
  }

  return (
    <>
      <RichTextEditorIconButton
        label={labels.insertImage}
        icon={ImagePlus}
        onClick={openDialog}
      />
      <ImageDialog
        title={labels.insertImage}
        submitLabel={labels.insert}
        form={form}
        open={open}
        onOpenChange={setOpen}
      >
        <form.Field name="file">
          {field => {
            const isInvalid = !field.state.meta.isValid

            const chooseFile = (event: React.ChangeEvent<HTMLInputElement>) =>
              field.handleChange(event.target.files?.[0])

            return (
              <Field data-invalid={isInvalid}>
                <FieldLabel htmlFor={field.name}>{labels.imageFile}</FieldLabel>
                <Input
                  id={field.name}
                  type="file"
                  accept={imageMediaTypes.join(',')}
                  onChange={chooseFile}
                  aria-invalid={isInvalid}
                />
                {isInvalid && <FieldError>{field.state.meta.errors[0]?.message}</FieldError>}
              </Field>
            )
          }}
        </form.Field>
      </ImageDialog>
    </>
  )
}

type EditableImageProps = Pick<NodeViewProps, 'selected' | 'updateAttributes' | 'deleteNode'> & {
  attributes: typeof Image.Type.attrs
}

function EditableImage({ attributes, selected, updateAttributes, deleteNode }: EditableImageProps) {
  const { labels, assets, disabled } = useRichTextEditor()
  const [editing, setEditing] = React.useState(false)
  const draft = { file: undefined, alt: attributes.alt, caption: attributes.caption ?? '' }

  const form = useImageForm(draft, describedImageDraft(labels), value => {
    updateAttributes(imageTexts(value))
    setEditing(false)
  })

  const openDialog = () => {
    form.reset(draft)
    setEditing(true)
  }

  return (
    <NodeViewWrapper className={cx('relative my-4 rounded-xl', selected && 'ring-ring ring-2')}>
      <RichText
        content={{
          version: richContentVersion,
          doc: { type: 'doc', content: [{ type: 'image', attrs: attributes }] },
        }}
        assets={assets}
      />
      {!disabled && (
        <div className="not-typeset absolute end-2 top-2 flex gap-1">
          <RichTextEditorIconButton
            variant="secondary"
            label={labels.editImage}
            icon={Pencil}
            onClick={openDialog}
          />
          <RichTextEditorIconButton
            variant="destructive"
            label={labels.removeImage}
            icon={Trash2}
            onClick={deleteNode}
          />
        </div>
      )}
      <ImageDialog
        title={labels.editImage}
        submitLabel={labels.save}
        form={form}
        open={editing}
        onOpenChange={setEditing}
      />
    </NodeViewWrapper>
  )
}

function ImageNodeView({ node, ...props }: NodeViewProps) {
  const attributes = decodeImageAttributes(node.attrs)

  return Option.isNone(attributes) ? (
    <NodeViewWrapper />
  ) : (
    <EditableImage
      attributes={attributes.value}
      {...props}
    />
  )
}

export const ImageNode = Node.create({
  name: 'image',
  group: 'block',
  atom: true,
  draggable: true,
  addAttributes: () => ({
    assetId: { default: '', rendered: false },
    alt: { default: '', rendered: false },
    caption: { default: null, rendered: false },
  }),
  parseHTML: () => [
    {
      tag: 'figure[data-asset-id]',
      getAttrs: element =>
        Option.getOrElse(
          decodeImageAttributes({
            assetId: element.getAttribute('data-asset-id'),
            alt: element.getAttribute('data-alt'),
            caption: element.getAttribute('data-caption'),
          }),
          () => false as const,
        ),
    },
  ],
  renderHTML: ({ node }) => {
    const attrs = Schema.decodeUnknownSync(Image.fields.attrs)(node.attrs)

    return [
      'figure',
      {
        'data-asset-id': attrs.assetId,
        'data-alt': attrs.alt,
        'data-caption': attrs.caption,
      },
    ]
  },
  addNodeView: () => ReactNodeViewRenderer(ImageNodeView),
})
