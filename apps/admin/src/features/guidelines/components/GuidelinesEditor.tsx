import type { SaveEditorialGuidelinesError } from '@inzpro/api-client/modules/editorial-guidelines'
import { GuidelinesChanged } from '@inzpro/api-contracts/modules/editorial-guidelines/errors'
import type { GuidelinesVersion } from '@inzpro/api-contracts/modules/editorial-guidelines/responses'
import {
  generalGuidelines,
  GuidelinesVersionNumber,
  maximumGuidelinesChangeNoteLength,
} from '@inzpro/domain/modules/guidelines/guidelines'
import { Button } from '@inzpro/ui/components/button'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { toast } from '@inzpro/ui/components/toast'
import { revalidateLogic, useForm, useSelector } from '@tanstack/react-form'
import { Schema } from 'effect'
import { useState } from 'react'
import { TextInputField } from '~admin/components/TextInputField'
import { RichDraftEditor } from '~admin/features/content/components/RichDraftEditor'
import { blankRichContent } from '~admin/features/content/utils/draft'
import { m } from '~admin/paraglide/messages.js'

import { useSaveGuidelinesMutation } from '../hooks/useSaveGuidelinesMutation'
import { guidelinesRouteApi } from '../utils'

type GuidelinesEditorProps = {
  current: GuidelinesVersion | null
}

const changeNoteProblem = (changeNote: string) => {
  if (changeNote.trim().length === 0) {
    return m['guidelines.changeNoteRequired']()
  }

  return changeNote.trim().length > maximumGuidelinesChangeNoteLength
    ? m['guidelines.changeNoteTooLong']({ max: maximumGuidelinesChangeNoteLength })
    : undefined
}

const saveFailureTitle = (error: SaveEditorialGuidelinesError) =>
  Schema.is(GuidelinesChanged)(error) ? m['guidelines.outdated']() : m['guidelines.saveFailed']()

const draftOf = (version: GuidelinesVersion | null) => ({
  baseNumber: version?.number ?? null,
  content: version?.content ?? blankRichContent(),
  changeNote: '',
})

export const GuidelinesEditor: React.FC<GuidelinesEditorProps> = ({ current }) => {
  const kind = guidelinesRouteApi.useSearch().kind ?? generalGuidelines
  const [defaultValues, setDefaultValues] = useState(() => draftOf(current))
  const saveMutation = useSaveGuidelinesMutation()

  const form = useForm({
    defaultValues,
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: Schema.toStandardSchemaV1(
        Schema.Struct({
          baseNumber: Schema.NullOr(Schema.toType(GuidelinesVersionNumber)),
          content: Schema.Any,
          changeNote: Schema.String.check(Schema.makeFilter(changeNoteProblem)),
        }),
      ),
    },
    onSubmit: ({ value }) => {
      void toast.promise(
        saveMutation
          .mutateAsync({
            params: { kind },
            payload: {
              baseNumber: value.baseNumber,
              content: value.content,
              changeNote: value.changeNote.trim(),
            },
          })
          .then(startFrom),
        {
          loading: { title: m['guidelines.saving']() },
          success: { title: m['guidelines.saved']() },
          error: (error: SaveEditorialGuidelinesError) => ({ title: saveFailureTitle(error) }),
        },
      )
    },
  })

  const baseNumber = useSelector(form.store, state => state.values.baseNumber)
  const outdated = current !== null && current.number > (baseNumber ?? 0)

  const startFrom = (version: GuidelinesVersion) => {
    const next = draftOf(version)
    setDefaultValues(next)
    form.reset(next)
  }

  const submit = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    void form.handleSubmit()
  }

  return (
    <form
      noValidate
      onSubmit={submit}
      className="flex min-w-0 flex-col gap-4"
    >
      <SectionHeader>
        <SectionHeaderContent>
          <SectionHeaderTitle>{m['guidelines.edit']()}</SectionHeaderTitle>
        </SectionHeaderContent>
      </SectionHeader>
      {outdated && (
        <div
          role="alert"
          className="flex flex-col items-start gap-2 rounded-2xl border p-4 text-sm"
        >
          <p className="font-medium">{m['guidelines.outdated']()}</p>
          <p className="text-muted-foreground">{m['guidelines.outdatedHint']()}</p>
          <Button
            type="button"
            variant="outline"
            onClick={() => startFrom(current)}
          >
            {m['guidelines.loadNewest']()}
          </Button>
        </div>
      )}
      <form.Field name="content">
        {field => (
          <RichDraftEditor
            key={baseNumber ?? 0}
            label={m['guidelines.content']()}
            value={field.state.value}
            onChange={field.handleChange}
            disabled={saveMutation.isPending}
            imageButton={null}
          />
        )}
      </form.Field>
      <form.Field name="changeNote">
        {field => (
          <TextInputField
            label={m['guidelines.changeNote']()}
            value={field.state.value}
            problem={field.state.meta.errors[0]?.message}
            onBlur={field.handleBlur}
            onChange={field.handleChange}
          />
        )}
      </form.Field>
      <Button
        type="submit"
        className="self-start"
        disabled={saveMutation.isPending || outdated}
      >
        {m['guidelines.publish']()}
      </Button>
    </form>
  )
}
