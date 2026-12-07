import type { UserQualificationPath } from '@inzpro/api-contracts/modules/preparation/responses'
import type { ExamPart } from '@inzpro/domain/modules/preparation/exam-access'
import { Button } from '@inzpro/ui/components/button'
import { FieldDescription, FieldLegend, FieldSet } from '@inzpro/ui/components/field'
import { useSelector } from '@tanstack/react-form'
import { LoaderCircle } from 'lucide-react'
import type React from 'react'

import { useRecalledQuestionSetForm } from '../../hooks/useRecalledQuestionSetForm'
import { defaultRecalledExamPart } from '../../utils'
import { RecalledExamChamberField } from './RecalledExamChamberField'
import { RecalledExamDateField } from './RecalledExamDateField'
import { RecalledExamPartField } from './RecalledExamPartField'
import { RecalledExamPathField } from './RecalledExamPathField'
import { RecalledExamSessionField } from './RecalledExamSessionField'
import { RecalledQuestionsField } from './RecalledQuestionsField'

type RecalledQuestionSetFormProps = {
  paths: ReadonlyArray<UserQualificationPath>
  initialPath: UserQualificationPath
  initialExamPart?: ExamPart
  onDone: () => void
}

export const RecalledQuestionSetForm: React.FC<RecalledQuestionSetFormProps> = ({
  paths,
  initialPath,
  initialExamPart,
  onDone,
}) => {
  const form = useRecalledQuestionSetForm(
    initialPath,
    defaultRecalledExamPart(initialPath.accessScope, initialExamPart),
    onDone,
  )

  const pathId = useSelector(form.store, state => state.values.qualificationPathId)
  const isSubmitting = useSelector(form.store, state => state.isSubmitting)
  const path = paths.find(candidate => candidate.id === pathId) ?? initialPath

  const submit = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    event.stopPropagation()

    void form.handleSubmit()
  }

  return (
    <form
      className="@container flex flex-col gap-12"
      onSubmit={submit}
      noValidate
    >
      {paths.length > 1 && (
        <RecalledExamPathField
          form={form}
          paths={paths}
          disabled={isSubmitting}
        />
      )}
      <RecalledExamPartField
        form={form}
        pathId={path.id}
        disabled={isSubmitting}
      />
      <FieldSet className="min-w-0">
        <FieldLegend>Szczegóły egzaminu</FieldLegend>
        <FieldDescription>
          Zmiany dotyczą tylko tego zgłoszenia. Twoje ustawienia ścieżki pozostaną bez zmian.
        </FieldDescription>
        <div className="flex flex-col gap-4 @lg:flex-row @lg:*:min-w-0 @lg:*:flex-1">
          <RecalledExamSessionField
            form={form}
            pathId={path.id}
            disabled={isSubmitting}
          />
          <RecalledExamChamberField
            form={form}
            generalChamberId={path.generalChamberId}
            disabled={isSubmitting}
          />
          <RecalledExamDateField
            form={form}
            disabled={isSubmitting}
          />
        </div>
      </FieldSet>
      <RecalledQuestionsField
        form={form}
        disabled={isSubmitting}
      />
      <Button
        type="submit"
        className="w-full max-w-xs self-center"
        disabled={isSubmitting}
      >
        {isSubmitting && <LoaderCircle className="animate-spin" />}
        Wyślij pytania
      </Button>
    </form>
  )
}
