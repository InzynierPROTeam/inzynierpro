import { hasPermission, contentEditPermission } from '@inzpro/domain/common/permission'
import type { RichContent } from '@inzpro/rich-content/rich-content'
import type { RichTextEditorAsset } from '@inzpro/ui/components/rich-text-editor/context'
import {
  RichTextEditor,
  RichTextEditorContent,
  RichTextEditorPreview,
} from '@inzpro/ui/components/rich-text-editor/editor'
import { RichTextEditorImageButton } from '@inzpro/ui/components/rich-text-editor/image'
import {
  RichTextEditorBlocks,
  RichTextEditorHistory,
  RichTextEditorMarks,
  RichTextEditorTableControls,
  RichTextEditorToolbar,
} from '@inzpro/ui/components/rich-text-editor/toolbar'
import { staffRouteApi } from '~admin/features/staff/utils'
import { m } from '~admin/paraglide/messages.js'

import { uploadContentImage } from '../lib/upload-image'
import { editorLabels } from '../utils/editor-labels'

type RichDraftEditorProps = {
  label: string
  value: RichContent
  onChange: (value: RichContent) => void
  assets?: ReadonlyArray<RichTextEditorAsset> | undefined
  disabled: boolean
  imageButton?: React.ReactNode
}

export const RichDraftEditor: React.FC<RichDraftEditorProps> = ({
  label,
  value,
  onChange,
  assets,
  disabled,
  imageButton = <ContentImageButton />,
}) => (
  <RichTextEditor
    className="gap-2"
    value={value}
    onValueChange={onChange}
    labels={{ ...editorLabels(), content: label }}
    assets={assets ?? []}
    disabled={disabled}
  >
    <RichTextEditorToolbar>
      <RichTextEditorHistory />
      <RichTextEditorMarks />
      <RichTextEditorBlocks />
      <RichTextEditorTableControls />
      {imageButton}
    </RichTextEditorToolbar>
    <RichTextEditorContent />
    <span className="text-muted-foreground text-xs font-medium">{m['content.preview']()}</span>
    <div className="min-w-0 rounded-2xl border p-4 [overflow-wrap:anywhere]">
      <RichTextEditorPreview />
    </div>
  </RichTextEditor>
)

const ContentImageButton = () => {
  const { session } = staffRouteApi.useRouteContext()

  return (
    hasPermission(session, contentEditPermission) && (
      <RichTextEditorImageButton onUpload={uploadContentImage} />
    )
  )
}
