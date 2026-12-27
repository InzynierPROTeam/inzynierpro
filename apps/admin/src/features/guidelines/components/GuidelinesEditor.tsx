import type { SaveEditorialGuidelinesError } from '@inzpro/api-client/modules/editorial-guidelines'
import { GuidelinesChanged } from '@inzpro/api-contracts/modules/editorial-guidelines/errors'
import type { GuidelinesVersion } from '@inzpro/api-contracts/modules/editorial-guidelines/responses'
import { maximumGuidelinesChangeNoteLength } from '@inzpro/domain/modules/guidelines/guidelines'
import { Button } from '@inzpro/ui/components/button'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { toast } from '@inzpro/ui/components/toast'
import { Schema } from 'effect'
import { useState } from 'react'
import { TextInputField } from '~admin/components/TextInputField'
import { RichDraftEditor } from '~admin/features/content/components/RichDraftEditor'
import { m } from '~admin/paraglide/messages.js'

import { useSaveGuidelinesMutation } from '../hooks/useSaveGuidelinesMutation'

type GuidelinesEditorProps = {
  current: GuidelinesVersion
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

export const GuidelinesEditor: React.FC<GuidelinesEditorProps> = ({ current }) => {
  const [base, setBase] = useState({ number: current.number, content: current.content })
  const [content, setContent] = useState(current.content)
  const [changeNote, setChangeNote] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const saveMutation = useSaveGuidelinesMutation()
  const problem = changeNoteProblem(changeNote)
  const outdated = current.number > base.number

  const startFrom = ({ number, content: newest }: GuidelinesVersion) => {
    setBase({ number, content: newest })
    setContent(newest)
    setChangeNote('')
    setSubmitted(false)
  }

  const submit = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitted(true)

    if (problem !== undefined) {
      return
    }

    void toast.promise(
      saveMutation
        .mutateAsync({
          payload: { baseNumber: base.number, content, changeNote: changeNote.trim() },
        })
        .then(startFrom),
      {
        loading: { title: m['guidelines.saving']() },
        success: { title: m['guidelines.saved']() },
        error: (error: SaveEditorialGuidelinesError) => ({ title: saveFailureTitle(error) }),
      },
    )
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
      <RichDraftEditor
        key={base.number}
        label={m['guidelines.content']()}
        value={content}
        onChange={setContent}
        disabled={saveMutation.isPending}
        imageButton={null}
      />
      <TextInputField
        label={m['guidelines.changeNote']()}
        value={changeNote}
        problem={submitted ? problem : undefined}
        onBlur={() => undefined}
        onChange={setChangeNote}
      />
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
