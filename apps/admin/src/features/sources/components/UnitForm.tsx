import type {
  DocumentSection,
  EditionTree,
} from '@inzpro/api-contracts/modules/learning-content/responses'
import {
  DocumentSectionAddress,
  enclosingUnitAddress,
  SectionPosition,
  isCitableDocumentSection,
} from '@inzpro/domain/modules/learning-content/document-section-address'
import {
  inForceSection,
  repealedSection,
} from '@inzpro/domain/modules/learning-content/document-section-status'
import { amendmentUnresolved } from '@inzpro/domain/modules/learning-content/eli-build'
import { RichContent, hasRichContent } from '@inzpro/rich-content/rich-content'
import { Button } from '@inzpro/ui/components/button'
import { Checkbox } from '@inzpro/ui/components/checkbox'
import { Field, FieldLabel } from '@inzpro/ui/components/field'
import { Input } from '@inzpro/ui/components/input'
import { Label } from '@inzpro/ui/components/label'
import { toast } from '@inzpro/ui/components/toast'
import { useForm, useSelector, revalidateLogic } from '@tanstack/react-form'
import { useIsMutating } from '@tanstack/react-query'
import { Option, Schema } from 'effect'
import { useId } from 'react'
import { RichDraftEditor } from '~admin/features/content/components/RichDraftEditor'
import { blankRichContent } from '~admin/features/content/utils/draft'
import { m } from '~admin/paraglide/messages.js'

import { saveUnit } from '../actions'
import { useInvalidateSources, useInvalidateSourceReviews } from '../hooks/useInvalidateSources'
import { editionRouteApi, treeToast, warningKey, removalKey } from '../utils'
import { RemoveUnit } from './RemoveUnit'
import { WarningLabel } from './WarningLabel'

type UnitFormProps = {
  initialAddress: string
  unit: DocumentSection | undefined
  position: number
  warnings: (typeof EditionTree.Type)['warnings']
  close: () => void
}

export const UnitForm = ({
  initialAddress,
  unit,
  position,
  warnings: allWarnings,
  close,
}: UnitFormProps) => {
  const id = useId()

  const content = unit?.content
    ? Schema.decodeUnknownOption(RichContent)(unit.content.content)
    : Option.some(blankRichContent())

  const initialContent: RichContent = Option.getOrElse(content, blankRichContent)
  const params = editionRouteApi.useParams()
  const invalidate = useInvalidateSources()
  const invalidateWork = useInvalidateSourceReviews()

  const matchesAddress = (target: DocumentSectionAddress | null, address: string) =>
    target === null || target === (unit?.address ?? address)

  const form = useForm({
    defaultValues: {
      originalAddress: unit?.address ?? null,
      address: initialAddress,
      parentAddress: String(unit?.parentAddress ?? ''),
      title: unit?.title ?? '',
      marker: unit?.marker ?? '',
      position,
      repealed: unit?.status === repealedSection,
      content: initialContent,
      warning: '',
    },
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: Schema.toStandardSchemaV1(
        Schema.Struct({
          originalAddress: Schema.NullOr(Schema.toType(DocumentSectionAddress)),
          address: DocumentSectionAddress,
          parentAddress: Schema.Union([Schema.Literal(''), DocumentSectionAddress]),
          title: Schema.String,
          marker: Schema.String,
          position: SectionPosition,
          repealed: Schema.Boolean,
          content: Schema.toType(RichContent),
          warning: Schema.String,
        }),
      ),
    },
    onSubmitInvalid: () => toast.error({ title: m['sources.treeError']() }),
    onSubmit: async ({ value }) => {
      const address = DocumentSectionAddress.make(value.address)

      const warning = allWarnings.find(
        item => warningKey(item) === value.warning && matchesAddress(item.address, value.address),
      )

      const saving = saveUnit({
        params,
        payload: {
          originalAddress: value.originalAddress,
          address,
          parentAddress: value.parentAddress
            ? DocumentSectionAddress.make(value.parentAddress)
            : Option.getOrNull(enclosingUnitAddress(address)),
          title: value.title.trim() || null,
          marker: isCitableDocumentSection(address) ? value.marker.trim() || null : null,
          position: SectionPosition.make(value.position),
          status: value.repealed ? repealedSection : inForceSection,
          content: hasRichContent(value.content) ? value.content : null,
          warning: warning ? { buildId: warning.buildId, index: warning.index } : null,
        },
      })
        .then(() => Promise.all([invalidate(), invalidateWork()]))
        .then(close)

      void toast.promise(saving, treeToast())
      await saving.catch(() => undefined)
    },
  })

  const removing = useIsMutating({ mutationKey: removalKey(params.editionId) }) > 0
  const busy = useSelector(form.store, state => state.isSubmitting) || removing
  const address = useSelector(form.store, state => state.values.address)
  const warnings = allWarnings.filter(item => matchesAddress(item.address, address))

  const unnumbered =
    Schema.is(DocumentSectionAddress)(address) && !isCitableDocumentSection(address)

  const markerField = 'marker'

  const submit = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    void form.handleSubmit()
  }

  if (Option.isNone(content)) {
    return (
      <div role="alert">
        <p>{m['sources.unsupportedUnit']()}</p>
        <Button
          variant="outline"
          onClick={close}
        >
          {m['common.cancel']()}
        </Button>
      </div>
    )
  }

  return (
    <form
      className="flex min-w-0 flex-col gap-4"
      onSubmit={submit}
    >
      <fieldset
        className="grid min-w-0 gap-4 sm:grid-cols-2"
        disabled={busy}
      >
        {(['address', 'parentAddress', 'title', markerField] as const).map(name => (
          <form.Field
            key={name}
            name={name}
          >
            {field => (
              <Field data-invalid={!field.state.meta.isValid}>
                <FieldLabel htmlFor={`${id}-${name}`}>
                  {{
                    address: m['sources.address'],
                    parentAddress: m['sources.unitParent'],
                    title: m['sources.unitTitle'],
                    marker: m['sources.unitMarker'],
                  }[name]()}
                </FieldLabel>
                <Input
                  id={`${id}-${name}`}
                  disabled={name === markerField && unnumbered}
                  value={field.state.value}
                  aria-invalid={!field.state.meta.isValid}
                  onChange={event => field.handleChange(event.target.value)}
                />
              </Field>
            )}
          </form.Field>
        ))}
        <form.Field name="position">
          {field => (
            <Field>
              <FieldLabel htmlFor={`${id}-unitPosition`}>{m['sources.unitPosition']()}</FieldLabel>
              <Input
                id={`${id}-unitPosition`}
                type="number"
                min={1}
                required
                value={String(field.state.value || '')}
                onChange={event => field.handleChange(Number(event.target.value))}
              />
            </Field>
          )}
        </form.Field>
        <form.Field name="repealed">
          {field => (
            <Label>
              <Checkbox
                checked={field.state.value}
                onCheckedChange={field.handleChange}
              />
              {m['sources.repealed']()}
            </Label>
          )}
        </form.Field>
      </fieldset>
      <form.Field name="content">
        {field => (
          <RichDraftEditor
            label={m['sources.unitContent']()}
            value={field.state.value}
            assets={unit?.content?.assets}
            onChange={field.handleChange}
            disabled={busy}
          />
        )}
      </form.Field>
      {warnings.length > 0 && (
        <form.Field name="warning">
          {field => (
            <fieldset
              disabled={busy}
              className="flex flex-col gap-2"
            >
              <legend>{m['sources.handleWarning']()}</legend>
              {warnings.map(item => {
                const key = warningKey(item)

                return (
                  <Label
                    key={key}
                    className="wrap-anywhere"
                  >
                    <Checkbox
                      checked={field.state.value === key}
                      onCheckedChange={checked => field.handleChange(checked ? key : '')}
                    />
                    <span>
                      {item.kind !== amendmentUnresolved && m['sources.confirmValidationWarning']()}
                      <WarningLabel warning={item} />
                    </span>
                  </Label>
                )
              })}
            </fieldset>
          )}
        </form.Field>
      )}
      <div className="flex flex-wrap gap-2">
        <Button
          variant={unit ? 'outline' : 'primary'}
          type="submit"
          disabled={busy}
        >
          {m['sources.saveUnit']()}
        </Button>
        <Button
          type="button"
          disabled={busy}
          variant="outline"
          onClick={close}
        >
          {m['common.cancel']()}
        </Button>
        {unit && (
          <RemoveUnit
            address={unit.address}
            close={close}
            disabled={busy}
          />
        )}
      </div>
    </form>
  )
}
